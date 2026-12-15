# Build breadcrumbs

Breadcrumbs show site hierarchy and link each ancestor page. Not for same-page views (see `tabs` (via `npx -y modern-web-guidance@latest retrieve "tabs"`)) or site-wide navigation (see `navbar` (via `npx -y modern-web-guidance@latest retrieve "navbar"`)).

## 1. Semantics

- Use `<nav aria-label="Breadcrumbs">` with an ordered list (`<ol>`) of `<li>` items, each holding an `<a>`. Use `ol`, not `ul`, for hierarchy.
- Give each `<nav>` a unique label when a page has several landmarks (e.g. "Breadcrumbs").
- Mark the current page (last item) with `aria-current="page"`. Keep it a link, not plain text.
- Dividers are decorative; do not write them as markup. Generate them in CSS with an empty alt to keep them out of the accessibility tree:

```css
/* The empty alt text after the slash hides the divider from screen readers; li + li skips the first item */
.breadcrumb > ol > li + li::before { content: "/" / ""; }
```

- A styled character (`/`, `›`, `>`) is the simplest divider; for an icon such as a chevron, follow the codebase icon pattern, keep it decorative, and see `icons` (via `npx -y modern-web-guidance@latest retrieve "icons"`).

## 2. Styling

- Lay out with `display: flex; flex-wrap: wrap; align-items: center; gap` on the `<ol>`; reset list styles.
- The trail must read as a path: separate steps with a slash, chevron, arrow, or slant shape. Plain links with separators are safest.
- **DO NOT** drop the separator in chip-like styles: pills, tags, and segmented bars then look like tabs or filters, and plain text is weak. Avoid both.
- Choose a visual variant:
  - **Plain (slash or chevron):** quiet trail. Underline links at rest or on hover and focus, never relying on color alone.
  - **Bar:** bordered `overflow: clip` container for large touch targets. Keep a separator in each segment after the first. Never wrap: above the measured natural width (round up), a container query stacks it in a column with compact rows, a 1px `border-block-start`, and a down chevron. For a joined pill, use a fixed `border-radius` (not `999px`, oval when tall), round the container (`border-radius: 999px`), use a 1px `border-inline-start` and no gap. Give the current `<li>` its link's background so the outside chevron sits on it. Round the container, not links, so the clip handles end caps; match end radii so an inset focus ring is not cut off.
  - **Pills / tags:** rounded or shaped links with separators for a prominent control. Show tag backgrounds only on hover.
- Style the current page distinctly (weight, color) and other links with a hover state.
- Custom palettes must meet WCAG AA contrast (4.5:1 for text) for links, hover, and the current page against their actual backgrounds (e.g. dark red on light gray). Keep a non-color cue on the current page (e.g. font weight).
- Provide a clear `:focus-visible` outline with at least `3:1` contrast against the background. For shaped or clipped segments, use a negative `outline-offset` or background/color change, since outlines get clipped.
- Lift the focused link above neighbors (`position: relative; z-index: 1` on `a:focus-visible`). Overlapping neighbors paint later and cover an outside ring.
In `forced-colors: active`, restore borders and an underline on `[aria-current="page"]` (backgrounds removed). A masked icon divider also needs `forced-color-adjust: none` and a system color such as `CanvasText`, since forced colors replaces the background.

### Shaped segments

Use **one** shape per trail; snippets are alternatives, not combinable. See `element-shape` (via `npx -y modern-web-guidance@latest retrieve "element-shape"`) for other shapes and fallbacks.

- Selectors are illustrative; use your own hook (`.breadcrumb` here), scoped to `> ol > li > a`.
- Make slant or point size responsive with `clamp()` and container units (`cqi`).
- Pair states with the shape: hover and current-page styles must use background or text color, not border color. Keep focus distinct from hover.
- Use a negative `outline-offset` for focus, since neighbors cover outside outlines.

#### Overlapping segments

Overlapping segments show hierarchy without a separator. Pull each under the previous with a negative inline margin and reverse source order so earlier segments sit above later ones. `sibling-index()` and `sibling-count()` remove per-item rules:

```css
.breadcrumb > ol > li { position: relative; z-index: calc(sibling-count() - sibling-index()); }
/* The focused segment sits above every other segment (the li is the stacking context, so lift it, not the link) */
.breadcrumb > ol > li:has(> a:focus-visible) { z-index: calc(sibling-count() + 1); }
```

#### Simple irregular shapes (`corner-shape`)

Prefer `corner-shape: bevel` with irregular `border-radius` for parallelograms and arrows. It has better support than `border-shape` and keeps per-side border widths, colors, and styles; `border-shape` needs explicit inner/outer shapes or a uniform stroke. Use logical corner properties so RTL mirrors automatically without `:dir(rtl)`.

Slant (`/`): bevel the start-start and end-end corners with horizontal radius equal to the slant and vertical radius 100%.

Arrow (`>`): bevel both end corners with horizontal radius equal to the point and vertical radius 50%. Overlap the next segment so each tip covers its flat start edge.

```css
.breadcrumb { --slant: clamp(.4rem, 2cqi, .75rem); }
.breadcrumb > ol, .breadcrumb > ol > li { gap: 0; }
.breadcrumb > ol > li > a {
  display: block;
  corner-shape: bevel;
  /* Extra inline padding equal to the slant keeps text out of the angled corners */
  padding: .55rem calc(var(--slant) + .8rem);
}
/* The shape shows direction, so drop the separator */
.breadcrumb > ol > li + li::before { content: none; }

/* SLANT ONLY: leans like "/" in LTR and "\" in RTL */
.breadcrumb > ol > li > a {
  border-start-start-radius: var(--slant) 100%;
  border-end-end-radius: var(--slant) 100%;
}
/* Overlap by the slant, minus a small visible gap (example .25rem), so the angled edges run parallel */
.breadcrumb > ol > li + li { margin-inline-start: calc(.25rem - var(--slant)); }

/* ARROW ONLY: tip on the end side; a contrasting segment border separates the overlapped edges */
.breadcrumb > ol > li > a {
  border-start-end-radius: var(--slant) 50%;
  border-end-end-radius: var(--slant) 50%;
}
.breadcrumb > ol > li + li { margin-inline-start: calc(var(--slant) * -1); }
```

#### Fully irregular shapes (`border-shape`)

Use `border-shape` only for shapes `corner-shape` cannot make, such as a notched arrow with a concave leading edge. Define the polygon in `--shape` and apply `border-shape` so borders and focus outlines follow it. Logical properties do not flip `polygon()` coordinates, so each shape needs a `:dir(rtl)` mirror.

```css
/* The first item drops the inner notch vertex so its leading edge stays flat */
.breadcrumb > ol > li > a {
  --shape: polygon(0 0, calc(100% - var(--point)) 0, 100% 50%, calc(100% - var(--point)) 100%, 0 100%, var(--point) 50%);
  padding: .55rem calc(var(--point) + .8rem);
  border-shape: var(--shape);
}
.breadcrumb > ol > li:first-child > a {
  --shape: polygon(0 0, calc(100% - var(--point)) 0, 100% 50%, calc(100% - var(--point)) 100%, 0 100%);
}
/* Overlap by slightly less than --point so the notch and tip interlock */
.breadcrumb > ol > li + li { margin-inline-start: calc(.25rem - var(--point)); }
/* RTL mirror: swap 0 with 100% and calc(100% - var(--point)) with var(--point) in each x coordinate */
.breadcrumb:dir(rtl) > ol > li > a {
  --shape: polygon(100% 0, var(--point) 0, 0 50%, var(--point) 100%, 100% 100%, calc(100% - var(--point)) 50%);
}
.breadcrumb:dir(rtl) > ol > li:first-child > a {
  --shape: polygon(100% 0, var(--point) 0, 0 50%, var(--point) 100%, 100% 100%);
}
```

## 3. Optional UX enhancements


- **Sibling menus:** when ancestors have meaningful siblings (e.g. docs sections), expose them in a menu. Keep the ancestor link navigating; put the toggle in a separate button, never inside the `<a>`. See `menu` (via `npx -y modern-web-guidance@latest retrieve "menu"`).
- **Long trails:** on narrow containers with more than 3 items, collapse the middle instead of wrapping, keeping the first and last two. Put hidden links in a popup opened by a "…" button; keep the full trail without script.
- **Long labels:** keep each item on one line; never truncate the current page. See `single-line-overflow` (via `npx -y modern-web-guidance@latest retrieve "single-line-overflow"`) for truncating ancestors and revealing full labels on demand without UX friction.

## Fallback strategy

### `corner-shape`

Browser support for corner-shape: Limited availability.
Supported by: Chrome 139 (Aug 2025) and Edge 139 (Aug 2025).
Unsupported in: Firefox and Safari.

- Rounded corners are not acceptable for slants and arrows. Keep plain bordered rectangular segments with a separator (`li + li::before`) as base style, and put all shape rules (`corner-shape`, radii, padding, overlap margins, `content: none` on the separator) inside `@supports (corner-shape: bevel)`, so unshaped segments neither overlap nor lose their separator.

### `sibling-index()` and `sibling-count()`

Baseline status for sibling-count() and sibling-index(): Newly available. It's been Baseline since 2026-08-18.
Supported by: Chrome 138 (Jun 2025), Edge 138 (Jun 2025), Firefox 154 (Aug 2026), and Safari 26.2 (Dec 2025).

- Without support, later segments paint on top: slants are unaffected, but arrow tips are hidden. Put stacking rules in `@supports (z-index: sibling-index())`, and gate the arrow shape on both `corner-shape` and `sibling-index()` so it stays plain with a separator otherwise:

```css
@supports (corner-shape: bevel) and (z-index: sibling-index()) {
  /* Arrow-only shape, overlap and stacking rules from above */
}
```

### `border-shape`

Browser support for border-shape: Limited availability.
Supported by: Chrome 147 (Apr 2026) and Edge 147 (Apr 2026).
Unsupported in: Firefox and Safari.

- Use `clip-path: var(--shape)` with the base polygon, and enhance inside `@supports (border-shape: polygon(0 0, 100% 0, 100% 100%))` by setting `clip-path: none` and applying `border-shape`.
- `clip-path` clips borders and outlines, so in the fallback use a color/background change plus negative `outline-offset` for focus.
- `clip-path` cuts slanted side borders, and `forced-colors: active` removes the shape background, so a clipped segment loses its outline. Under forced colors, drop the clip and use plain bordered segments with a text separator so the trail still reads as a path:

```css
@media (forced-colors: active) {
  /* Only without border-shape: with it, the border follows the shape and needs no change */
  @supports not (border-shape: polygon(0 0, 100% 0, 100% 100%)) {
    .breadcrumb > ol > li > a { clip-path: none; border: 2px solid LinkText; }
    .breadcrumb > ol > li + li { margin-inline-start: 0; } /* undo the shape overlap */
    .breadcrumb > ol > li + li::before { content: "›" / ""; } /* the shape no longer shows direction */
  }
}
```

- The trail stays fully functional; only borders and outlines differ.
