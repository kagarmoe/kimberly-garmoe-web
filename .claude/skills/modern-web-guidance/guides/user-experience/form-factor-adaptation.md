# Adapt to the form factor

Same interface runs on phones, laptops, and foldables with touch, mouse, or keyboard. Size controls for input, let components adapt to their container, and keep text and controls clear of system UI.

For page-level responsive techniques (dynamic viewport units, aspect ratios, fluid type), see `responsive-design` (via `npx -y modern-web-guidance@latest retrieve "responsive-design"`).

## Implementation

### Size targets for the input method

Make every control at least 24×24 CSS pixels (WCAG 2.5.8), and 44×44 on touch screens, where fingertips are less precise (WCAG 2.5.5). Sentence links are exempt. For checkboxes and radios, wrap input in its `<label>` and size label. Keep small icons compact by extending hit area with pseudo-element. Space controls so extended hit areas neither overlap nor pass screen edge.

```css
:root { --target-size: 24px; }
@media (pointer: coarse) {
  :root { --target-size: 44px; }
}
:where(button, select, textarea, input:not([type="checkbox"], [type="radio"]), [role="button"], nav a, label:has(input[type="checkbox"], input[type="radio"])) {
  min-block-size: var(--target-size);
  min-inline-size: var(--target-size);
}
:where([role="button"], nav a, label:has(input[type="checkbox"], input[type="radio"])) { display: inline-flex; align-items: center; }
.icon-button { position: relative; }
.icon-button::after {
  content: "";
  position: absolute;
  inset: -10px;
}
```

### Let components respond to their container

Use container queries, not viewport-width media queries, for component layout so components adapt wherever placed. Keep media queries for what container cannot know: input device (such as `pointer: coarse`) and user settings (such as `prefers-color-scheme`).

```css
.product-list {
  /* Name containers so queries inside nested containers target the right ancestor. */
  container: products / inline-size;
}
/* A container query styles the container's descendants, never the container itself. */
@container products (inline-size > 40rem) {
  .product-card { display: grid; grid-template-columns: 10rem 1fr; }
}
```

DO NOT query `height` or `block-size` on `inline-size` container; it measures only width. Use `container-type: size` only on container with definite height.

- For more container query patterns (cards), see `size-aware-styling` (via `npx -y modern-web-guidance@latest retrieve "size-aware-styling"`).
- To change layout by child elements (e.g., side-by-side card with image), see `content-based-styling` (via `npx -y modern-web-guidance@latest retrieve "content-based-styling"`).

### Keep UI clear of notches and system bars

With edge-to-edge `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`, pad fixed and edge-anchored UI by safe-area insets.

```css
.bottom-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  padding-bottom: max(0.75rem, env(safe-area-inset-bottom, 0px));
  padding-left: max(0.75rem, env(safe-area-inset-left, 0px));
  padding-right: max(0.75rem, env(safe-area-inset-right, 0px));
}
```

Pad top-edge UI with `safe-area-inset-top`.

Fixed bars cover content scrolling under them, so focused element can hide behind one. Set `scroll-padding-bottom` (or `scroll-padding-top` for top bar) on scroll container to at least bar's height, including safe-area padding, so focused elements scroll clear of bar (WCAG 2.4.11 Focus Not Obscured (Minimum) requires focused element at least partly visible).

```css
html {
  scroll-padding-bottom: calc(3.5rem + env(safe-area-inset-bottom, 0px));
}
```

### Balance headings and prettify body text

Apply `text-wrap: balance` to short headings (`h1, h2, h3`) and `text-wrap: pretty` to body text (`p, li`) to prevent typographic orphans. For full rules, see `improve-text-layout-and-legibility` (via `npx -y modern-web-guidance@latest retrieve "improve-text-layout-and-legibility"`). DO NOT apply either to `*`: both add layout overhead, and `balance` helps only short blocks.

### Label icon-only buttons

Give every icon-only button accessible name via `aria-label`, `<img alt>`, or visually hidden text. Hide decorative icons with `aria-hidden="true"`. For more patterns, see `accessibility` (via `npx -y modern-web-guidance@latest retrieve "accessibility"`).

### Keep content inside its box

Never let text and controls clip, squash to zero dimensions, or overflow at any viewport width down to 320 CSS pixels (WCAG 1.4.10). Content needing two-dimensional layout to be understood (data tables, maps, diagrams) may scroll horizontally in its own container while page does not. Make that container keyboard-scrollable with `tabindex="0"`, with `role="region"` and accessible name. For responsive tables, see `responsive-table` (via `npx -y modern-web-guidance@latest retrieve "responsive-table"`).

```css
/* Media never overflows its column. */
img, video { max-inline-size: 100%; block-size: auto; }
/* Long words and URLs wrap instead of widening the page. */
body { overflow-wrap: break-word; }
/* Long URLs and code also wrap inside flex items and table cells. */
:where(a, code) { overflow-wrap: anywhere; }
/* Flex and grid items don't shrink below their content by default. Let non-control items shrink so controls keep their minimum size. */
:where(.toolbar > :not(button, input, select, textarea, a, [role="button"], label)) { min-inline-size: 0; }
.toolbar { display: flex; }
/* The target-size minimum lets controls in a crowded row shrink below their text, so let nav bars and toolbars that are already rows wrap. */
:where(nav, nav ul, .toolbar) { flex-wrap: wrap; }
```

- Use `min-block-size` instead of fixed `height` on text containers.
- Use `overflow-wrap: break-word` for text; use `anywhere` only on elements holding long unbroken strings such as links and code: `anywhere` also lets flex items and table cells shrink below their longest word, breaking ordinary words mid-word.
- DO NOT truncate headings with `text-overflow: ellipsis`, and do not clip controls with `overflow: hidden` on parents.
- DO NOT set `overflow-x: hidden` or `clip` on `html` or `body` to stop sideways scrolling: content past edge is cut off and cannot be scrolled to. Make too-wide element fit instead.
- For OS text scaling, see `respect-os-text-scale` (via `npx -y modern-web-guidance@latest retrieve "respect-os-text-scale"`). For dynamic form-control sizing as users type, see `form-fields-automatically-fit-contents` (via `npx -y modern-web-guidance@latest retrieve "form-fields-automatically-fit-contents"`).

## Fallback strategies

### Text wrapping

Baseline status for text-wrap: balance: Widely available. It's been Baseline since 2024-05-13.
Supported by: Chrome 114 (May 2023), Edge 114 (Jun 2023), Firefox 121 (Dec 2023), and Safari 17.5 (May 2024).

Browser support for text-wrap: pretty: Limited availability.
Supported by: Chrome 117 (Sep 2023), Edge 117 (Sep 2023), and Safari 26 (Sep 2025).
Unsupported in: Firefox.

Browsers without support ignore `text-wrap: balance` and `text-wrap: pretty` and wrap normally. No fallback is needed.
