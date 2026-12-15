# Visual effects

## Depth and texture

- Layer multiple shadows for realistic soft depth.
- Use `filter: drop-shadow()` instead of `box-shadow` for non-rectangular shapes or transparent PNGs.
- Use `mix-blend-mode` and `background-blend-mode` for lighting overlays. Limit scope with `isolation: isolate`.

```css
.hero {
  background-image: url('texture.png'), linear-gradient(to bottom, #fff, #eee);
  background-blend-mode: soft-light;
}
```

## Gradients and `color-mix()`

Use `in oklab` or `in oklch` to specify the interpolation color space for gradients or `color-mix()` explicitly.

- Prefer `in oklab` by default for `color-mix()`, especially neutrals. `oklch` gives no benefit for neutrals. Due to Chromium bug 565837690, low-chroma oklch colors have powerless hue angles (`none`) resolving to `0deg` (magenta-red), causing unintended reddish/pink tint shifts. Cartesian `in oklab` scales `(a, b)` linearly toward `(0, 0)` without a polar hue angle, preserving exact hue and preventing tint shifts.
- `in oklab` stays in gamut more easily (with in-gamut endpoints) but can wash out desaturated middle colors between opposing saturated hues.
- `in oklch` preserves chroma better between two distinct saturated chromatic hues, but can exceed device gamut more easily, especially for larger differences. Avoid `in oklch` for alpha fades or neutrals.
- *DON'T* use `in srgb` unless you have a specific reason (e.g. a color picker that must interpolate in srgb).

### Fallback

Some pre-2024 browsers lack gradient color interpolation space support.
To support them, use the token only where safe by defining a variable:

```css
:root {
  --in-oklab: ;
  --in-oklch: ;
}

@supports (background: linear-gradient(in oklab, white, black)) {
  :root {
    --in-oklab: in oklab;
    --in-oklch: in oklch;
  }
}
```

Then use it:

```css
.card {
  background: linear-gradient(to bottom var(--in-oklab), var(--accent-color), var(--darker));
}
```

- **Important:** For this technique, always keep a non-empty gradient preamble without the token; otherwise it is a syntax error in older browsers.
- You do NOT need this for `color-mix()`. A browser supporting `color-mix()` also supports its `in <color-space>` argument.

## Patterns

Create many patterns with CSS gradients and hard stops: more flexible and performant than SVGs or external images because they access surrounding CSS variables and lengths.
Do not repeat the position twice. Use `0` or `0%`; gradient fixup auto-adjusts it.

Examples:

Vertical stripes, `1em` wide each:

```css
background: linear-gradient(to right, var(--color-1) 50%, var(--color-2) 0) 0 / 2em;
```

Diagonal stripes, `1em` wide each:

```css
background: repeating-linear-gradient(-45deg, var(--color-1) 0 1em, var(--color-2) 0 2em);
```

Checkerboard with `1em` squares:

```css
background: repeating-conic-gradient(var(--color-1) 0 25%, var(--color-2) 0 50%) 0 / 2em 2em;
```

Polka dot with `.5em` radius dots spaced `2em` apart (horizontally/vertically; multiply by `sqrt(2)` for diagonal distance):

```css
--distance: 2em;
--radius: .5em;
--polka: radial-gradient(circle, var(--color-1) var(--radius), transparent calc(var(--radius) + 1px));
background: var(--polka) 0 0, var(--polka) var(--distance) var(--distance) var(--color-2);
background-size: calc(var(--distance) * 2) calc(var(--distance) * 2);
```

Simple pie chart:

```css
.pie {
  --p: 80%;
  width: 60px;
  aspect-ratio: 1;
  border-radius: 50%;
  background: conic-gradient(var(--color-1) var(--p), transparent 0%) var(--color-2);
}
```

**Important:** CSS backgrounds are not exposed to assistive technologies. Always pair gradient charts with accessible text: visible percentage text or an accessible label for a simple proportion, or a semantic `<table>` or `<dl>` for multi-part breakdowns.

## Accessibility considerations

Text/icons over a gradient or pattern, and gradient-filled text, need enough contrast against every gradient color. Check each stop: 4.5:1 for text, 3:1 for large text (at least 24px, or 18.66px bold), 3:1 for icons (WCAG 1.4.3 Contrast (Minimum), WCAG 1.4.11 Non-text Contrast). See `color` (via `npx -y modern-web-guidance@latest retrieve "color"`) for more.

```css
.myButton {
  /* The label color has at least 4.5:1 contrast against both gradient stops. */
  color: #111111;
  background: linear-gradient(in oklab, #ffffff, #aaaaff);
}
```
