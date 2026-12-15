# Build a Styled Progress Bar

`<progress>` element is semantic way to represent task completion progress, like downloading or uploading information or completing part of multi-step process. Using native element helps accessibility: screen readers have implicit `role="progressbar"` and can announce values.

This guide implements fully styled horizontal progress bar with style customizations.

## Progress bar or progress ring?

- If space is constrained or square aspect ratio is preferable, consider circular progress bar (progress ring): `progress-ring` (via `npx -y modern-web-guidance@latest retrieve "progress-ring"`)
- Prefer spinners for most indeterminate progress scenarios (`spinner` (via `npx -y modern-web-guidance@latest retrieve "spinner"`)). Use indeterminate progress bars when indeterminate state is temporary and soon replaced by determinate progress bar (e.g. waiting for upload metadata before progress % can show).

## Markup

1. **Use native `<progress>` element**: It provides built-in accessibility and platform-consistent behavior.
2. Use `max` if you need scale other than default 0-1 scale.
3. For specific progress value, set `value`. Omit `value` for indeterminate state (e.g. before concrete feedback starts).
4. Associate progress element with label using `<label for="...">`, `aria-labelledby`, or `aria-label`.

## What type of customization is needed?

For limited styling, these properties suffice:
- `accent-color` changes progress bar color.
- `width` / `inline-size` change progress bar width.
- `height`/`block-size` apply inconsistently — test first.
- `writing-mode: vertical-lr` for vertical bars.
- Effects apply after painting: `opacity`, `filter`, `clip-path`, masks, transforms, `box-shadow`, etc.

If limited styling suffices, skip next section.

WARNING: Certain properties (e.g. `border-radius`, `background`, `border`) silently disable default progress bar styling. If you need styling beyond properties above, implement fully custom styling as described next. Do NOT apply more extensive styling "just in case it works".

## Fully custom styling

### 1. Basic setup

- MANDATORY: Use `appearance: none` to enable custom styling.
- Reset UA borders with `border: 0 solid`.
- To clip active bar to element's border-radius, use `overflow: clip` OR apply same `border-radius` to bar. Do NOT use `border-radius: inherit` on bar, which depends on shadow DOM element structure.

```css
progress {
  /* Reset default browser styles */
  appearance: none;
  border: 0 solid;
  /* Clip bar to element’s border-radius  */
  overflow: clip;
}
```

### 2. Styling

- Style track on `progress` element itself.
- Target progress bar with right browser pseudo-element: `::-webkit-progress-value` for WebKit/Blink and `::-moz-progress-bar` for Firefox.
- MANDATORY: Do NOT group `-webkit-` and `-moz-` pseudo-elements in one rule. Rule is invalid and ignored. `:is()` and `:where()` don't help, as they don't support pseudo-elements.
- Each browser-targeted pseudo-element must appear exactly once. Route state-specific customizations (e.g. indeterminate segment size and animation) through custom properties set on `progress` element itself.
- Optional: Transition `inline-size` on fill so determinate value changes animate instead of jumping. Firefox sizes fill in layout and ignores it, which is harmless.

```css
progress {
  --progress-bar-radius: 1e5px;
  border-radius: var(--progress-bar-radius);
  /* Apply color for custom progress track (background) */
  background: var(--progress-bar-track, var(--color-neutral-90));
  /* Subtle depth on the empty part of the track */
  box-shadow: inset 0 1px 2px rgb(0 0 0 / 0.1);
}

/* Let <progress> styling show through */
progress::-webkit-progress-bar {
  background: transparent;
}

/* Webkit, Chrome */
progress::-webkit-progress-value {
  background: var(--progress-bar-fill, var(--accent-color));
  border-radius: var(--progress-bar-radius);
  transition: inline-size 0.3s;
}

/* Firefox */
progress::-moz-progress-bar {
  background: var(--progress-bar-fill, var(--accent-color));
  border-radius: var(--progress-bar-radius);
  transition: inline-size 0.3s;
}
```

### 3. Indeterminate state styling

**Add custom animation for indeterminate state:** Turn fill pseudo-element into short segment and slide it along track.
- Style fill itself; do NOT recreate it as background on `progress`.
- Indeterminate fill exists only through its animation: keyframes set its length with real `inline-size` (this beats Chromium's UA inline `inline-size`) and move it with `translate`. Do NOT use `scale` for length; it distorts any pattern painted on fill.
- `translate` percentages resolve against fill's own width, so express positions in track units: make `progress` inline-size container and use `cqi` in keyframes. Include `margin-right: auto` in `from, to` so Chromium lays fill out at physical left in RTL too.
- Use transforms, not margins, to move fill.
  - Transforms keep animation in compositor (unless `inline-size` is animated).
  - Margins break in RTL for two reasons:
    - Firefox positions indeterminate fill using only its physical left margin, so `margin-inline-start` has no effect in RTL and fill never moves.
    - In Chromium and WebKit, which lay fill out as normal block, once margin pushes fill past track end, margins add up to more than track. Standard CSS resolves by ignoring `margin-left` in RTL, so segment jumps to edge instead of sliding off it.
  - `translate` applies after layout, so neither problem applies.
- To mirror motion in RTL (as Chrome's native bar does), reverse animation under `:dir(rtl)`:

```css
progress:dir(rtl) {
  --progress-bar-indeterminate-animation: progress-bar-indeterminate var(--progress-bar-indeterminate-animation-duration) infinite linear reverse;
}
```

- Define public `--progress-bar-indeterminate-*` properties on `progress` (their name already scopes them to state) so consumers can override them without knowing about `:indeterminate`.
- To vary segment length (e.g. leading edge races ahead and trailing edge catches up), set `--progress-bar-indeterminate-animation` to two concurrent animations: one whose keyframes animate `translate` in `cqi` (position) and one whose keyframes animate `inline-size` (length). Each gets its own keyframes and easing. Do NOT try to shape both edges in one keyframe list; per-keyframe `animation-timing-function` applies to every property in keyframe.
- `--progress-bar-animation` applies in both states and can be used for effects e.g. determinate shimmer. `revert-rule` overrides only when set, to maximize composability.
- Never disable indeterminate animation (`animation: none` leaves zero-width fill in Chromium). For reduced motion, slow it down instead.

```css
progress {
  /* Lets the fill position itself in track units (cqi) */
  container-type: inline-size;
  /* Segment length relative to the track */
  --progress-bar-indeterminate-size: 30%;
  --progress-bar-indeterminate-animation-duration: 1.5s;

  /* Respect prefers-reduced-motion */
  @media (prefers-reduced-motion: reduce) {
    --progress-bar-indeterminate-animation-duration: 10s;
  }
}

progress:indeterminate {
  --progress-bar-animation: var(
      --progress-bar-indeterminate-animation,
      progress-bar-indeterminate var(--progress-bar-indeterminate-animation-duration) infinite linear
    );
}

/* Add to the existing pseudo-element rules */
progress::-webkit-progress-value {
  animation: var(--progress-bar-animation, revert-rule);
}

progress::-moz-progress-bar {
  animation: var(--progress-bar-animation, revert-rule);
}

/* Physical: left to right regardless of direction (reverse under :dir(rtl) to mirror). */
@keyframes progress-bar-indeterminate {
  from, to {
    inline-size: var(--progress-bar-indeterminate-size);
    /* Pin to the physical left; Chromium would otherwise lay the fill out at the inline start */
    margin-right: auto;
  }
  from { translate: -100%; } /* Own width: fully outside the left edge */
  to { translate: 100cqi; }  /* Track width: fully outside the right edge */
}
```

### Additional Accessibility Considerations

In addition to guidelines above:
* **Announce completion without stealing focus**: Don't set `tabindex` or call `.focus()` on `<progress>`. It is non-interactive, and moving focus to it disrupts keyboard users. To announce when background task finishes, update polite status element (`role="status"` or `aria-live="polite"`).
* **Don't add fallback text inside `<progress>`**: Modern browsers ignore text inside `<progress>`, and assistive technologies don't use it.
* Avoid `aria-busy` + `aria-describedby` on unlabeled generic `<div>`. `aria-busy` has inconsistent screen reader support, and `aria-describedby` on unnamed `<div>` without role is ignored by assistive technologies. If region's content is not ready while loading, hide it with `hidden` or `aria-hidden="true"`.
* **DO** ensure proper contrast between progress bar and track when adding custom styles.
* **Consider alternatives to represent indeterminate state**: Indeterminate progress bar animations displayed in parallel with other content can distract some users.

## Fallback strategies

### Fallbacks & browser support for accent-color

Support for accent-color: Limited availability.
Supported by: Chrome 93 (Aug 2021), Edge 93 (Sep 2021), Firefox 92 (Sep 2021), and Safari 26.2 (Dec 2025).

`accent-color` property is progressive enhancement.
Browsers without support ignore it and use their default UI colors.

If `accent-color` is unsupported and progress bar styling is required, use customized styling method to apply preferred styling.

### Fallbacks & browser support for `revert-rule`

Baseline for revert-rule: Newly available since 2026-09-14.
Supported by: Chrome 148 (May 2026), Edge 148 (May 2026), Firefox 150 (Apr 2026), and Safari 27 (Sep 2026).

If `revert-rule` is unsupported, `animation: var(--progress-bar-animation, revert-rule)` falls back to `animation-name: revert-rule` with `0s` duration when `--progress-bar-animation` is unset. This is harmless no-op when no `@keyframes revert-rule` exists.
