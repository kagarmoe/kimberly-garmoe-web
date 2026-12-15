# Anchor Positioning Tab Underline

In a tab menu, underline the active tab and animate the underline between active tab positions with anchor positioning. This does not work when a tab change loads a new web page.

You can also add an animated dot for the active tab in a vertical tab bar.

Create the underline with a `::before` pseudo-element on the `<ul>` containing `<li>` elements. **A pseudo-element is preferred: it keeps the DOM clean and avoids extra elements for decorative effects.**

```css
ul::before {
  /* Use a pseudo-element on the container to represent the animated indicator */
  content: '';
}
```

Make the active list item an anchor with the `anchor-name` property. Its value must start with `--`.

```css
li.active {
  /* Make a unique anchor-name for the active element. */
  anchor-name: --active;
}
```

Tether the underline to the active item anchor with `position-anchor` matching the anchor's `anchor-name`. Set `position: absolute`.

```css
ul::before {
  /* Tether the underline to the active element. */
  position: absolute;
  position-anchor: --active;
}
```

Position the underline with logical insets and `anchor(self-start)` or `anchor(self-end)`. Unlike `start`/`end`, these keywords use the underline's writing mode, not its containing block's. This keeps anchor sides consistent with logical insets for an RTL tab list inside an LTR page when no underline ancestor establishes a containing block in the RTL section.

```css
ul::before {
  /* DO NOT use position-area, which can not be transitioned. */
  /* Add a small gap between the indicator and the tab's block-end edge. */
  inset-block-start: calc(anchor(self-end) + .1lh);
  inset-inline-start: anchor(self-start);
  inset-inline-end: anchor(self-end);
}
```

Add height and visual styles. Forced colors mode replaces background colors; in `@media (forced-colors: active)`, give the indicator a system color background or it disappears.

```css
ul::before {
  /* Apply your project's styles for the indicator */
  block-size: .25lh;
  background: red;

  @media (forced-colors: active) {
    /* A system color, which forced colors mode keeps, so the indicator stays visible */
    background: CanvasText;
  }
}
```

Finally, add a transition on the `inset` properties.

```css
ul::before {
  @media (prefers-reduced-motion: no-preference) {
    /* MANDATORY: The transition must be wrapped in a prefers-reduced-motion media query to respect user preferences. */
    transition: inset .2s;
  }
}
```

This is only a visual indicator; do not replace the appropriate `aria-current="page"` or `aria-selected` values.

```html
<!-- MANDATORY: Provide explicit assistive technology state alongside the visual tab underline -->
<nav aria-label="Primary">
  <ul>
    <li class="active">
      <a href="/home" aria-current="page">Home</a>
    </li>
    <li>
      <a href="/about">About</a>
    </li>
  </ul>
</nav>
```

## Fallback strategies

### Anchor positioning

Baseline status for the css.types.anchor capability: Newly available. It's been Baseline since 2026-01-13.
Supported by: Chrome 125 (May 2024), Edge 125 (May 2024), Firefox 147 (Jan 2026), and Safari 26 (Sep 2025).

Without anchor positioning, hide the pseudo-element and draw a static `border-block-end` on the active tab; it follows the tab's writing mode.

```css
@supports not (position-anchor: --active) {
  ul::before {
    content: none;
  }

  ul li.active {
    /* Choose a color appropriate to the app theme. */
    border-block-end: .25lh solid currentColor;
  }
}
```

### Anchor positioning animations

Browser support for Anchor positioning animations and transitions: Limited availability.
Supported by: Chrome 125 (May 2024), Edge 125 (May 2024), and Safari 26 (Sep 2025).
Unsupported in: Firefox.

If the browser can position the underline but cannot transition `anchor()` values, keep the anchored underline; it jumps to the new active tab on selection change.
