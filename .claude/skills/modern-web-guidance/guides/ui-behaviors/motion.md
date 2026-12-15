# Motion

- Use `clip-path` and `mask-image` for geometric reveals and smooth fade-outs. Both clip the element's own focus outline, so for focusable clipped/masked elements (e.g., a scroll container with `tabindex="0"`) draw the focus indicator on an unclipped parent.
- Use Scroll-Driven Animations (`animation-timeline: scroll()`) for non-essential scroll-bound effects instead of JS listeners.
- Use View Transitions to animate seamlessly between complex layout states.

## Performance

- Animate `opacity` and `transform` (including individual properties, e.g. `translate` instead of `left/right/top/bottom`) to stay on the compositor thread.
- Use `transition-behavior: allow-discrete`, `@starting-style`, and (for top-layer elements like `<dialog>` or `[popover]`) `overlay` for native discrete entry/exit animation. See `animate-element-entry-exit` (via `npx -y modern-web-guidance@latest retrieve "animate-element-entry-exit"`) and `animate-to-from-top-layer` (via `npx -y modern-web-guidance@latest retrieve "animate-to-from-top-layer"`).

```css
.popover-reveal {
  /* Transition discrete display and top-layer overlay alongside opacity */
  transition:
    opacity ease-out,
    display,
    overlay;
  transition-duration: 0.2s;
  /* Separate after transition so the shorthand doesn't reset it or fail in older browsers */
  transition-behavior: allow-discrete;
}
```

## Accessibility

- Provide a pause mechanism: Let users stop auto-running carousels, banners, or other persistent animations. Moving, blinking, or scrolling content that starts automatically, lasts more than five seconds, and appears beside other content needs a visible control to pause, stop, or hide it, like a keyboard-accessible `<button>` next to the content (WCAG 2.2.2 Pause, Stop, Hide). `prefers-reduced-motion` doesn't replace the control: users who have not enabled that setting still need to stop motion. If the button label changes between "Pause" and "Play", don't also set `aria-pressed`, or screen readers announce a pressed "Play" button.
- Default to static views: Consider static states by default, letting users opt in to motion.
- Don't exceed flash limits (three per second): Never include rapid light-to-dark flashing; it can cause seizures. This applies regardless of motion preference, so don't put flashing content inside `@media (prefers-reduced-motion: no-preference)` (WCAG 2.3.1 Three Flashes or Below Threshold: at most three flashes per second).
- Keep the final state: When turning off an animation, keep the element in its final state so content isn't hidden (e.g., at `opacity: 0`) and focus/selection indicators still appear.

### Respect reduced motion

Always respect reduced motion preferences. Choose `@media (prefers-reduced-motion: no-preference)` or `@media (prefers-reduced-motion: reduce)` based on whether reduced motion removes the animation entirely or only adjusts its parameters:
- Use `@media (prefers-reduced-motion: no-preference)` when reduced motion means no animation at all. Apply the animation only where needed instead of declaring it broadly and canceling it with `animation: none`.
- Use `@media (prefers-reduced-motion: reduce)` when reduced motion changes animation parameters, like slowing `animation-duration`.

DO NOT globally apply `animation-duration: 0.01ms;`; it can make some animations _more_ jarring. Handle reduced motion case by case: nest the `@media` query inside the rule to keep both versions together. Keep non-motion transitions (such as `color` or `background-color` changes on links and buttons) enabled. Only dampen or disable spatial movement, scaling, rotation, or persistent animations.

#### Opt in to motion with `@media (prefers-reduced-motion: no-preference)`

When reduced motion should have no animation, default to the static state and enable animation inside `@media (prefers-reduced-motion: no-preference)`. Don't set `animation` and override it with `animation: none`:

```css
/* Good: Default to static state and opt in to full motion */
.spinner {
  @media (prefers-reduced-motion: no-preference) {
    animation: spin 1s linear infinite;
  }
}
```

#### Adjust animation parameters with `@media (prefers-reduced-motion: reduce)`

When animation should still run under reduced motion with gentler parameters, declare the base animation and override only changed properties inside `@media (prefers-reduced-motion: reduce)`:

```css
/* Good: Slow down the animation for reduced motion instead of canceling it */
progress:not([value]) {
  animation: slide 1s infinite linear;
  @media (prefers-reduced-motion: reduce) {
    animation-duration: 20s;
  }
}
```

## Working with animation and transition events in JavaScript

On `AnimationEvent` (`animationstart`, `animationiteration`, `animationend`, `animationcancel`) and `TransitionEvent` (`transitionrun`, `transitionstart`, `transitionend`, `transitioncancel`), `event.target` gives the originating DOM element; for the specific `Animation` object (`Animation`, `CSSAnimation`, or `CSSTransition`), use readonly `event.animation`.

Without `event.animation`, you can usually find the `Animation` instance with `event.target.getAnimations()` filtered by `event.animationName` (or `event.propertyName` for transitions). Prefer `event.animation` directly; this fallback fails in some cases:
- Web Animations API (`element.animate()`) animations have no `animationName`, so name filtering can't match them.
- Filtering by `animationName` for `AnimationEvent`s is ambiguous when multiple same-name animations attach to one element.
  - Filtering on `transitionProperty` for `TransitionEvent`s works because there is only one event per transition property.
- `event.target` points to the originating DOM element, not distinguishing element versus pseudo-element animations. `event.animation.effect.pseudoElement` exposes the target pseudo-element directly.

```js
// Works in most basic CSS animation cases, but fails for WAAPI animations,
// duplicate animation names on the same element, or pseudo-elements.
document.addEventListener('animationstart', (event) => {
  const animation = event.target
    .getAnimations()
    .find((anim) => anim.animationName === event.animationName);
  console.log(animation);
});

// PREFERRED: Directly access the exact Animation object via event.animation
document.addEventListener('animationstart', (event) => {
  const animation = event.animation;
  console.log(animation);
});
```

Feature-detect support with `'animation' in AnimationEvent.prototype` (or in `TransitionEvent.prototype`).

When reduced motion prevents an animation or transition (applied only in `@media (prefers-reduced-motion: no-preference)`, set to `none`, or zero duration with no delay), `animationend` and `transitionend` never fire. If code waits for these to remove or hide an element, continue immediately when `element.getAnimations()` is empty, or keep a short opacity transition.
