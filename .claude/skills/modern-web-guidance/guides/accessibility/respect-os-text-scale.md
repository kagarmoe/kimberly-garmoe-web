# Respect Operating System Text Scale

## Overview

Users with visual impairments often set OS text scaling (Dynamic Type on iOS or Font Size scaling on Android/ChromeOS). By default, mobile browsers ignore these settings.

Avoid static pages and fragile JavaScript layout calculations. Opt into native OS text scaling with `<meta name="text-scale">`. When active, the browser scales the root font size (`1rem`) to the user's OS preference. All relative (`rem`/`em`) font sizes, layouts, and spacing then scale automatically.

## Implementation

### 1. Opt Into OS Text Scaling

Place `<meta name="text-scale">` in `<head>`. This tells supporting browsers the layout is modern, adaptive, and safe to scale:

```html
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width" />
  
  <!-- Opt this page into OS-level dynamic type and accessibility text scaling -->
  <meta name="text-scale" content="scale" />
  
  <title>Adaptive Accessibility Layout</title>
</head>
```

### 2. Use Relative Typography & Spacing

Define font sizes with `rem` or `em`, not fixed `px`. Use unitless line heights so they scale with computed font size.

Use relative margins and padding when spacing depends on text size or must adapt on scaling. Spacing independent of text may use fixed units when appropriate, if scaling causes no clipping, overlap, content loss, or unusable layout:

```css
body {
  font-family: system-ui, sans-serif;
  /* Inherits the root font-size, which scales automatically with the OS setting */
  line-height: 1.5;      /* Unitless so it scales proportionally with computed font-size */
  padding: 1.5rem;       /* Scales proportionally to prevent dense crowding at larger scales */
}

h1 {
  font-size: 2.25rem;    /* Scales proportionally to the root base */
  margin-bottom: 1rem;
}
```

Set the base text size on `body` only when the design needs a size other than the inherited default; otherwise inherit. Set sizes on specific elements, such as headings, with relative units such as `rem` or `em`. Use `rem` for root-relative size and `em` for parent-relative size. Do not set a custom font size on `:root` or `html`.

#### Fluid Typography

Fluid typography MAY use viewport-relative units such as `vw` if font sizes also include a font-relative component such as `rem` or `em`. For more techniques, including container query units and `clamp()`, see `fluid-scaling` (via `npx -y modern-web-guidance@latest retrieve "fluid-scaling"`).

Avoid sizing text only with viewport units:

```css
/*  DO NOT DO THIS: The font size does not respond fully to user text scaling */
.heading {
  font-size: 5vw;
}
```

Instead, combine a font-relative value with viewport-relative scaling and use relative minimum and maximum bounds:

```css
.heading {
  font-size: clamp(2rem, 1.25rem + 2vw, 4rem);
}
```

Test that text resizes to at least 200% of its default size without loss of content or functionality. For fluid typography, keep the maximum font size no more than 2.5 times the minimum. Also test reflow at a 320 CSS-pixel viewport width (equivalent to 400% zoom from a 1280 CSS-pixel-wide viewport). Content MUST remain available without two-dimensional scrolling, except where essential.

### 3. Use Scalable Responsive Breakpoints

Responsive breakpoints MUST NOT assume default text size. When a breakpoint responds to available text space, prefer content-driven layouts, container queries, or `em`-based media queries over fixed pixel thresholds.

Test responsive layouts with OS text scaling and browser zoom. Text MUST remain readable and content visible without overlap, clipping, or horizontal scrolling.

### 4. Ensure Content Wrapping & Flexible Heights

Scaled text needs more vertical and horizontal space to prevent truncation or overlap. Design layouts to expand around content instead of forcing rigid coordinates:

* Allow Text Containers to Grow: Text-containing components and containers MUST grow to fit scaled text. Avoid fixed `height` or `block-size` and restrictive `max-height` or `max-block-size` values that clip or overflow. Prefer content-driven sizing; use `min-height` or `min-block-size` only for a minimum size.
* Allow Natural Wrapping: Do not restrict inline-axis text wrapping with `white-space: nowrap` on sentence-containing blocks. Let text reflow naturally.
* Employ Flexible Flexbox & Grid wrapping (Optional Example): For multi-column card galleries, use reflowing columns such as `repeat(auto-fit, minmax(min(100%, 16rem), 1fr))` so items stack vertically when relative width thresholds are crossed:

```css
/* Card container using min-height to ensure expansion and auto-fit to reflow if needed */
.card {
  padding: 1.5rem;
  border: 1px solid #ccc;
  border-radius: 8px;
  /* Use min-height so the box expands vertically when the font is enlarged */
  min-height: 10rem;
}
```

### 5. DO NOT Override the Root Font Size

With the `<meta name="text-scale" content="scale">` opt-in, DO NOT set root `font-size` in your stylesheet. This includes `:root` or `html` declarations, absolute units, relative units, and calculated values.

Do not override the root font size with a fixed value:

```css
/*  DO NOT DO THIS: This can prevent the browser from applying text scaling */
html {
  font-size: 16px;
}
```

Do not combine the `<meta name="text-scale" content="scale">` opt-in with `env(preferred-text-scale)` to apply OS text scaling manually. The browser applies the scale through the opt-in; both cause double-scaling:

```css
/*  DO NOT DO THIS: The meta opt-in already applies the operating system text scale */
:root {
  font-size: calc(1rem * env(preferred-text-scale));
}
```

Leave root font size to the browser. The browser applies the OS text scale automatically to content sized relative to root font size.

## Fallback Strategies

<meta name="text-scale">: Limited availability. Chrome 146 (Mar 2026), Edge 146 (Mar 2026). Unsupported: Firefox, Safari.

Without support, the layout degrades gracefully to the browser default base font size (typically 16px); users can still use manual page zoom or pinch-to-zoom.