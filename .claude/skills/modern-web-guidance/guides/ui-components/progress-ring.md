# Progress ring

Progress ring (or circular progress bar) gives visual feedback on task status. Its circular shape suits dashboards, card components, or constrained space, unlike linear bar.

This guide implements progress ring by:

- Using native `<progress>` as semantic foundation so screen readers and keyboard users access it out of box.
- Styling with `conic-gradient()` and `mask-image` for responsive, themeable ring without SVG path manipulation.
- Using CSS Custom Properties and `@property` for smooth, GPU-accelerated fill transitions.

For indeterminate loading, see `spinner` (via `npx -y modern-web-guidance@latest retrieve "spinner"`).

## Implementation

### 1. Markup

Use wrapper for visual ring and optional center content. `<progress>` stays semantic source of truth. Use utility class to visually hide native bar while keeping it accessible.

```html
<div class="progress-ring-wrapper">
  <progress value="75" max="100" aria-label="Task progress" class="progress-ring"></progress>
  <!-- Optional: Content to display in the center. Hidden from assistive
       technologies because it repeats the value of the <progress> element. -->
  <div class="progress-ring-content" aria-hidden="true">
    75%
  </div>
</div>
```

Hide center content from assistive technologies with `aria-hidden="true"`. `<progress>` already exposes its value, so screen readers would announce it twice.

If center content shows value differently ("3 of 5 files", percentage), set same text in `aria-valuetext` on `<progress>` whenever updating it; otherwise screen readers get only number.

### 2. Styles

#### Hiding Native UI
To style `<progress>` as ring, first hide default browser progress-bar styling.

```css
/* Hide native bars */
progress.progress-ring::-webkit-progress-bar {
  display: none;
  background: none;
}
progress.progress-ring::-webkit-progress-value {
  display: none;
  background: none;
}
progress.progress-ring::-moz-progress-bar {
  display: none;
  background: none;
}
progress.progress-ring::slider-fill {
  display: none;
  background: none;
}
```

#### Container and Ring

Wrapper is positioning context; `<progress>` handles gradient. Forced colors mode removes background gradients, so in `@media (forced-colors: active)`, opt ring out with `forced-color-adjust: none` and draw with system colors, or it disappears.

```css
.progress-ring-wrapper {
  position: relative;
  display: grid;
  place-items: center;
}

progress.progress-ring {
  --size: 150px;
  --thickness: 16px;
  --track-color: #f1f5f9;
  --fill-color: #3b82f6;
  --value: attr(value type(<number>));
  width: var(--size);
  height: var(--size);

  transition: --value 0.4s cubic-bezier(0.4, 0, 0.2, 1);
  border-radius: 50%;

  background: conic-gradient(
    var(--fill-color) calc(var(--value) * 1%),
    var(--track-color) 0
  );

  /* MANDATORY: Clip the background to the border-area. */
  background-clip: border-area;
  border: var(--thickness) solid transparent;
  background-origin: border-box;

  @media (forced-colors: active) {
    /* Keeps the gradient, which forced colors mode removes, and draws it in system colors */
    forced-color-adjust: none;
    --fill-color: CanvasText;
    --track-color: Canvas;
  }
}

.progress-ring-content {
  /* Positioned in the center of the wrapper */
  position: absolute;
}
```

You can also use `radial-gradient` for rounded end caps.

#### Enable smooth transitions with `@property`

To animate smoothly on value changes, register `--value` as numeric custom property.

Value transitions may disorient users with motion sensitivities. Respect `prefers-reduced-motion`: use 0 second (immediate) duration by default, longer for users with no preference.

```css
@property --value {
  syntax: '<number>';
  inherits: true;
  initial-value: 0;
}

progress.progress-ring {
  transition: --value 0s ease-in-out;
  @media (prefers-reduced-motion: no-preference) {
    transition-duration: 0.4s;
  }
}

```

### 3. Progress Updates

Update `value` on `<progress>` and text content of `.progress-ring-content` (if showing percentage) whenever value changes.

### 4. Optional Success State

Use CSS attribute selector to update ring appearance automatically (e.g., green) at completion.

```css
/* Change the fill color to green when the progress reaches 100% */
progress.progress-ring[value="100"] {
  --fill-color: #10b981;
}
```

## Fallback strategies

Do not add fallback value inside `<progress>`. Assistive technology does not use it and modern browsers ignore it.

#### Animation fallback

Baseline status for Registered custom properties: Newly available. It's been Baseline since 2024-07-09.
Supported by: Chrome 85 (Aug 2020), Edge 85 (Aug 2020), Firefox 128 (Jul 2024), and Safari 16.4 (Mar 2023).

Without `@property`, ring jumps instantly to new value instead of transitioning. Usually this is fine and breaks nothing.

If transition is essential, detect `@property` support and use `requestAnimationFrame()` loop to interpolate `--value` in older browsers.

Browser support for background-clip: border-area: Limited availability.
Supported by: Chrome 150 (Jun 2026), Edge 150 (Jul 2026), and Safari 18.2 (Dec 2024).
Unsupported in: Firefox.

Without `background-clip: border-area`, fall back to `mask-image` to hollow `<progress>`'s center.

```css
/* Declarations inside a top-level @supports need a selector, or the parser drops them. */
@supports not (background-clip: border-area) {
  progress.progress-ring {
    mask-image: radial-gradient(
      transparent calc(50% - var(--thickness)),
      black calc(50% - var(--thickness) + 0.5px)
    );
    border: 0;
  }
}
```

Browser support for attr(): Limited availability.
Supported by: Chrome 133 (Feb 2025), Edge 133 (Feb 2025), and Firefox 155 (Sep 2026).
Unsupported in: Safari.

Without `attr()` CSS function for any property, use `MutationObserver` to sync `value` to `--value`.

```js
if (!CSS.supports("width: attr(value type(<number>))")) {
  const observer = new MutationObserver(() => {
    progress.style.setProperty("--value", progress.getAttribute("value"));
  });
  observer.observe(progress, {
    attributes: true,
    attributeFilter: ["value"],
  });
}
```
