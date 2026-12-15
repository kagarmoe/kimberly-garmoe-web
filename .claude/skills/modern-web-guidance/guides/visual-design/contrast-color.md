# Ensure text readability with dynamic background colors
When building reusable UI components (badges, buttons, headers, footers)/customizable themes, keeping text readable on variable background colors can be challenging. `contrast-color()` CSS function resolves to `black` (`rgb(0, 0, 0)`)/`white` (`rgb(255, 255, 255)`), maximizing contrast ratio (targeting at least 4.5:1 WCAG AA contrast) against specified solid `<color>` value.
## Determine optimal text color
For variable/dynamically injected background color, let browser compute safest text color. MANDATORY: Set `color` property with `contrast-color()`, passing background color (or its custom property).
```css
.badge {
  /* Define the background color as a custom property */
  --badge-bg: #e02424;
  background-color: var(--badge-bg);
  /* MANDATORY: Dynamic contrasting color */
  color: contrast-color(var(--badge-bg));
}
```
DO NOT: Use `contrast-color()` for `background-color`. It's designed for foreground colors (like text/borders) contrasting against given background color.
## Integrate with theming
Because `contrast-color()` accepts any valid `<color>`, including CSS custom properties, it's powerful in design systems. Centralize background themes as variables so foreground contrast updates automatically when theme shifts, even to user-specified colors. DO: Reference shared background variables inside `contrast-color()` to keep synchronization over application.
```css
.theme-card {
  background-color: var(--theme-surface-color);
  color: contrast-color(var(--theme-surface-color));
}

.theme-container[data-theme="light"] {
  --theme-surface-color: #f4f4f4;
}
.theme-container[data-theme="dark"] {
  --theme-surface-color: #1a1a1a;
}
.theme-container[data-theme="custom"] {
  --theme-surface-color: var(--user-custom-theme);
}
```
DO NOT: Hard-code separate text color per interaction state when background is dynamic; reintroduces mismatch `contrast-color()` prevents.
## Fallback strategies
Baseline for contrast-color(): Newly available since 2026-04-10. Support: Chrome 147 (Apr 2026), Edge 147 (Apr 2026), Firefox 146 (Dec 2025), and Safari 26 (Sep 2025). For browsers without `contrast-color()`, give fallback. If background color is known and fixed, use hard-coded contrasting color. For variable background colors (like theme custom properties with unknown runtime color), choose one of five fallbacks below based on UI requirements and browser targets. Always declare static fallback `color` outside any `@supports` block, and wrap both Relative Color Syntax (`color(from ...)`) and `contrast-color()` rules in `@supports` blocks, unless declaration value uses no arbitrary substitution function (`var()`, `if()`, etc.).
| Strategy | Best For... | Considerations |
| :--- | :--- | :--- |
| Calculate contrast with `color(xyz)` | Automated CSS-only contrast calculation; meets WCAG 1.4.3 Contrast (Minimum). | Highest quality CSS-only fallback. |
| Text Shadow | Quick readability boost on any background. | Can look "dirty" or "glowy"; may not fit all designs. |
| Text Stroke | Preserves font weight while ensuring edge contrast. | Use `paint-order` to avoid thinning letterforms, if available. |
| Translucent Overlay | Ensures a minimum contrast area behind text. | Changes background color look under text; requires separate text element. |
| SVG Filters | Reactive contrast that updates as background changes. | Requires separate text element; hacky implementation. |
### Recommended: Calculate contrast with `color(xyz)`
To meet WCAG 1.4.3 Contrast (Minimum), calculate contrasting color with Relative Color Syntax in CIE XYZ D65 color space, where relative luminance is `y` value. Note `white` is `color(xyz 0.9505 1 1.089)`, D65 white point. Baseline for Relative colors: Newly available since 2024-09-16. Support: Chrome 125 (May 2024), Edge 125 (May 2024), Firefox 128 (Jul 2024), and Safari 18 (Sep 2024).
```css
@supports (color: color(from red xyz x y z)) and (opacity: sign(1)) {
  .badge {
    --wcag-y-threshold: 0.17913;
    --y: max(0, sign(var(--wcag-y-threshold) - y));
    color: color(from var(--badge-bg) xyz calc(var(--y) * 0.9505) var(--y) calc(var(--y) * 1.089));
  }
}
```
### Alternative CSS Fallbacks
DO: Select fallback matching design constraints if RCS is insufficient/unsupported. Keep base fallback `color` outside `@supports`, wrap fallback decoration in `@supports not (color: contrast-color(red))`, and apply `contrast-color(var(--badge-bg))` inside `@supports (color: contrast-color(red))`, unless declaration value uses no arbitrary substitution function (`var()`, `if()`, etc.).
#### Option 1: Text Stroke
Baseline for Text stroke and fill (compatibility prefixes): Widely available since 2017-04-05. Support: Chrome 4 (Jan 2010), Edge 15 (Apr 2017), Firefox 49 (Sep 2016), Safari 3 (Oct 2007), and Safari iOS 2 (Jul 2008).
```css
.badge--stroke {
  --badge-bg: #e02424;
  background-color: var(--badge-bg);
  color: #fff;
}

@supports not (color: contrast-color(red)) {
  .badge--stroke {
    -webkit-text-stroke: 4px black;
  }
}
```
#### Option 2: Text Stroke with `paint-order` to preserve letterforms
Baseline for paint-order: Widely available since 2024-03-22. Support: Chrome 123 (Mar 2024), Edge 123 (Mar 2024), Firefox ≤66, and Safari ≤12.
```css
@supports not (color: contrast-color(red)) {
  .badge--stroke {
    -webkit-text-stroke: 4px black;
    paint-order: stroke fill;
  }
}
```
#### Option 3: Translucent background overlay

```css
@supports not (color: contrast-color(red)) {
  .badge--overlay::before {
    content: "";
    position: absolute;
    inset: 0;
    background-color: rgb(0 0 0 / 0.4);
    z-index: 0;
  }
  .badge--overlay span {
    position: relative;
    z-index: 1;
  }
}
```
#### Option 4: Text Shadow

```css
@supports not (color: contrast-color(red)) {
  .badge--shadow {
    text-shadow: 0 1px 3px rgb(0 0 0 / 0.8);
  }
}
```
#### Option 5: SVG Filters
Baseline for SVG filters: Widely available since 2015-07-29. Support: Chrome 5 (May 2010), Edge 12 (Jul 2015), Firefox 3 (Jun 2008), and Safari 6 (Jul 2012).
1. Load this SVG filter definition. Add it directly to HTML document to support Safari versions affected by [this WebKit bug](https://bugs.webkit.org/show_bug.cgi?id=320118), blocks external and data URL filter references. Otherwise, load it from external file, either SVG file/inlined in CSS.
```html
<!-- Technique from https://miunau.com/posts/dynamic-text-contrast-in-css/ -->
<svg xmlns="http://www.w3.org/2000/svg" version="1.1" height="0" style="display: none;">
  <defs>
    <filter id="contrast-filter" color-interpolation-filters="sRGB">
      <feColorMatrix type="matrix"
        values="0.2126 0.7152 0.0722 0 0
          0.2126 0.7152 0.0722 0 0
          0.2126 0.7152 0.0722 0 0
          0 0 0 1 0"/>
      <feMorphology operator="dilate" radius="2"/>
      <feComponentTransfer>
        <feFuncR type="linear" slope="-255" intercept="128"/>
        <feFuncG type="linear" slope="-255" intercept="128"/>
        <feFuncB type="linear" slope="-255" intercept="128"/>
      </feComponentTransfer>
      <feComposite operator="in" in2="SourceGraphic"/>
    </filter>
  </defs>
</svg>
```
2. Wrap text in `<span>`.
```html
<div class="badge--svg">
  <span>Badge content</span>
</div>
```
3. Apply filter to `<span>` when `contrast-color()` is unsupported.
```css
@supports not (color: contrast-color(red)) {
  .badge--svg span {
    color: var(--badge-bg);
    filter: url(#contrast-filter);
  }
}
```
