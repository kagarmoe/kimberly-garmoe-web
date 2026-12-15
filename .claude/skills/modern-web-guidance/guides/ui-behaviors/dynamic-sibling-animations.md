# Creating a stagger animation

Stagger animations animate ordered elements sequentially with a slight delay, not all at once. Use them in lists, galleries, or navigation menus to guide the eye.

## Stagger animations with `sibling-index()`

Use `sibling-index()` on `animation-delay` so each element's animation is offset in proportion to its position in its parent. `sibling-index()` returns a 1-based integer, so multiply it by a time value to produce a delay.

```css
#stagger-list > .item {
  --stagger-time: 0.1s; /* Example step delay */
  /* Hold initial keyframe during each sibling's stagger delay */
  animation: fade-in 0.4s both;
  /* Offset each sibling's delay by its 1-based index */
  animation-delay: calc(sibling-index() * var(--stagger-time));
}
```

MANDATORY: Respect user preferences and disable the animation for users who prefer reduced motion.

```css
@media (prefers-reduced-motion: reduce) {
  /* Disable animation for users who prefer reduced motion. */
  #stagger-list > .item {
    animation: none;
  }
}
```

## Fallback strategies

sibling-count() and sibling-index(): Newly available since 2026-08-18.
Supported by: Chrome 138 (Jun 2025), Edge 138 (Jun 2025), Firefox 154 (Aug 2026), and Safari 26.2 (Dec 2025).

If your Baseline target lacks `sibling-index()`, feature-detect so older browsers still get staggered animations. Test with a literal time: `@supports (animation-delay: calc(sibling-index() * 0.1s))` in CSS and `!CSS.supports('animation-delay: calc(sibling-index() * 0.1s)')` in JavaScript. DO NOT use `var()` inside `@supports` or `CSS.supports()`: custom property references parse as valid everywhere and always return `true`.

For dynamic lists (or new implementations), use JavaScript to set a 1-based `--sibling-index` custom property on each child. MANDATORY: Wrap this in a `!CSS.supports('animation-delay: calc(sibling-index() * 0.1s)')` check to avoid unnecessary JavaScript in supporting browsers.

```js
if (!CSS.supports('animation-delay: calc(sibling-index() * 0.1s)')) {
  const staggerList = document.getElementById('stagger-list');
  [...staggerList.children].forEach((el, index) => {
    el.style.setProperty('--sibling-index', index + 1);
  });
}
```

Set the base `animation-delay` with `var(--sibling-index)`. MANDATORY: Wrap the `sibling-index()` override in `@supports (animation-delay: calc(sibling-index() * 0.1s))`. `calc(sibling-index() * var(--stagger-time))` contains `var(--stagger-time)`, so CSS defers syntax validation until computed-value time. Without `@supports`, browsers lacking `sibling-index()` accept the second declaration at parse time, discard the fallback, and reset `animation-delay` to `0s` as Invalid at Computed-Value Time.

```css
#stagger-list > .item {
  --stagger-time: 0.1s; /* Example step delay */
  animation: fade-in 0.4s both;
  animation-delay: calc(var(--sibling-index) * var(--stagger-time));
}

/* MANDATORY: Gate sibling-index() in @supports using a literal time unit */
@supports (animation-delay: calc(sibling-index() * 0.1s)) {
  #stagger-list > .item {
    animation-delay: calc(sibling-index() * var(--stagger-time));
  }
}
```

When refactoring an existing `:nth-child()` stagger stylesheet where client-side JavaScript is undesirable (e.g. static or server-rendered CSS with a small fixed item count), keep `:nth-child()` delay rules inside `@supports not (animation-delay: calc(sibling-index() * 0.1s))` instead of injecting `--sibling-index`. This prevents higher-specificity `:nth-child()` selectors from overriding `sibling-index()` in supporting browsers:

```css
#stagger-list > .item {
  --stagger-time: 0.1s; /* Example step delay */
  animation: fade-in 0.4s both;
}

/* Literal time in @supports avoids var() always-true parsing */
@supports (animation-delay: calc(sibling-index() * 0.1s)) {
  #stagger-list > .item {
    animation-delay: calc(sibling-index() * var(--stagger-time));
  }
}

/* Gate :nth-child() so its higher specificity doesn't override sibling-index() */
@supports not (animation-delay: calc(sibling-index() * 0.1s)) {
  #stagger-list > .item:nth-child(1) { animation-delay: 0.1s; }
  #stagger-list > .item:nth-child(2) { animation-delay: 0.2s; }
  #stagger-list > .item:nth-child(3) { animation-delay: 0.3s; }
}
```
