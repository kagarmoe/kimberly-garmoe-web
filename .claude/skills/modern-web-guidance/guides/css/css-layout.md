# CSS Layouts and Responsive Design

1. [1 Fundamentals](#1-fundamentals)
   1. [Which layout mode to use?](#11-which-layout-mode-to-use)
   2. [Working principles](#12-working-principles)
2. [2 Flexbox](#2-flexbox)
3. [3 Grid and subgrid](#3-grid-and-subgrid)
   1. [Code example: grid and subgrid](#31-code-example-grid-and-subgrid)
4. [4 Container queries](#4-container-queries)
   1. [Code example: fluid typography using container query units](#41-code-example-fluid-typography-using-container-query-units)
5. [5 Native overlays, anchor positioning, and stacking contexts](#5-native-overlays-anchor-positioning-and-stacking-contexts)
6. [6 Overflow tracking and layout stability](#6-overflow-tracking-and-layout-stability)
7. [7 Viewport mechanics and track distribution](#7-viewport-mechanics-and-track-distribution)
8. [8 Grid lanes (aka masonry)](#8-grid-lanes-aka-masonry)

## 1 Fundamentals

Use the browser layout engine for performance; prefer intrinsic sizing, logical properties, and `aspect-ratio` over hardcoded sizes or complex media queries.

### 1.1 Which layout mode to use?

Read top to bottom; stop at first match. Layouts nest; each decision applies to that container.

1. **Simple row OR column of items?** Use **flexbox**: 1D, content-first, distribution on one axis.
2. **Must a nested element align with grandparent grid tracks?** Use **subgrid**: 2D, relationship-first, inherits parent tracks so grandchildren align across siblings.
3. **Complex page or component with rows AND columns?** Use **grid**: 2D, layout-first, define the skeleton and content fills it.
4. **Long prose flow splitting into balanced columns?** Use **multi-column**: 1D flow, newspaper-style.
5. **Varied-height items needing tight packing?** Use **grid** with `grid-auto-flow: dense` today; use native masonry ("grid lanes") only with Baseline target support (see [§8](#8-grid-lanes-aka-masonry)).
6. **Must an element float above the page, tethered to a trigger across DOM boundaries/stacking contexts?** Use **anchor positioning**: `anchor-name` on the trigger, `position-anchor` on the overlay (see [§5](#5-native-overlays-anchor-positioning-and-stacking-contexts)).

### 1.2 Working principles

- Use logical properties (`inline-size`, `block-size`, `margin-inline`, `padding-block`, `inset-inline-start`) for dimensions/spacing. See `css` (via `npx -y modern-web-guidance@latest retrieve "css"`) for coverage.
- Use the content-first vs layout-first model: flexbox when items dictate flow, grid when you define the skeleton.
- Use `place-*` shorthands (`place-content`, `place-items`, `place-self`) to align both axes at once.
- Prefer intrinsic sizing (`min-content`, `max-content`, `fit-content()`) and flexible tracks (`fr`, `minmax()`) to fixed `width`/`height`: fewer media queries, resilient layouts.
- Do NOT use `overflow: hidden` to mask layout issues. Fix the source.
Replaced elements (`<canvas>`, `<img>`, `<svg>`, `<video>`, `<iframe>`) default to `display: inline`, adding gaps. Do not clip with `overflow`; use a block display-outside value (e.g. `display: block`, `grid`, `flex`).
- Use `aspect-ratio` to reserve media space and prevent layout shift before assets load.

```css
.sidebar       { inline-size: max-content; }    /* Size to longest unbreakable token. */
.main-content  { inline-size: fit-content; }    /* Grow to available space, no further. */
.media         { aspect-ratio: 16 / 9; inline-size: 100%; block-size: auto; }
body.centered  { display: grid; place-content: center; min-block-size: 100dvb; }
```

> For `calc-size()` and constraint-aware intrinsic sizing, see `calculate-with-intrinsic-sizes` (via `npx -y modern-web-guidance@latest retrieve "calculate-with-intrinsic-sizes"`).

## 2 Flexbox

Support for flex-wrap: balance: Limited availability.
Supported: Chrome 150 (Jun 2026), Edge 150 (Jul 2026).
Unsupported: Firefox, Safari.

1D layout: items flow on one **main** axis, aligned on the **cross** axis. Use for navbars, toolbars, item rows, single-row/column distribution.

**Do:**

- Establish a context with `display: flex`; set the main axis with `flex-direction` (`row` default).
- Use `flex-wrap: wrap` when overflow is possible. `nowrap` without `overflow: auto/hidden` spills on narrow viewports.
- Layer `flex-wrap: balance` after `flex-wrap: wrap` on wrapped compact rows (tag clouds, filter pills, button groups, nav links) to distribute evenly and avoid one orphaned last-row item. Unsupported browsers fall back to `wrap`.
- Use the `flex` shorthand `<grow> <shrink> <basis>` (e.g. `flex: 1 1 250px`) on items, not individual `flex-grow`/`flex-shrink`/`flex-basis`.
- Use `gap` (or `row-gap`/`column-gap`) between items, not child margins.
- Prefix positional alignment with `safe` (e.g. `align-items: safe center`) to avoid clipping focusable content when the container is narrower than content.
- Push one item to the main-axis far end with `margin-inline-start: auto` (or `margin-block-start: auto`). Standard escape hatch.
- Override per-item cross-axis alignment with `align-self`.
- Use `align-items` to center items on the cross axis; `margin: auto` on one item to center both axes; `align-content` only for wrapped containers with extra cross-axis space.
- Set `min-inline-size: 0` (or `min-width: 0`) on flex items with unbreakable content (URLs, code, long strings); by default they do not shrink below content size, causing overflow.

**Do not:**

- Do not use `justify-self` on flex items; it works only on grid, block, absolutely positioned layouts. Use auto margins.
- Do not use `order` or `flex-direction: *-reverse` to reorder interactive content: they change visual order only, while DOM order drives focus, so tab flow will not match display.
- Do not confuse `space-around` (half-gap at ends) with `space-evenly` (equal gaps before/between/after).
- Do not forget the axis flip: with `flex-direction: column`, `justify-content` aligns on the block axis and `align-items` on the inline axis, opposite the default.
- Do not size both container and children to fill each other; this causes overflow and surprises. Give one side a definite size.
- Do not set both `flex-basis` and `width`/`inline-size`: `flex-basis` wins in flex context and `width` is ignored. Use `flex-basis` (or `flex` shorthand) as the single sizing source of truth.

```css
.card-grid        { display: flex; flex-flow: row wrap; gap: 1rem; }
.card-item        { flex: 1 1 250px; }                  /* grow, shrink, basis */
.card-item-action { margin-inline-start: auto; }        /* Push to main-axis end. */
.toolbar          { display: flex; align-items: safe center; }
.tag-list         { display: flex; flex-wrap: wrap; flex-wrap: balance; gap: 0.5rem; }
```

## 3 Grid and subgrid

Baseline status for Subgrid: Widely available since 2023-09-15.
Supported: Chrome 117 (Sep 2023), Edge 117 (Sep 2023), Firefox 71 (Dec 2019), Safari 16 (Sep 2022).

2D layout: define rows AND columns, or let the engine derive them. Subgrid lets a nested grid inherit parent tracks so grandchildren align across siblings.

**Choosing grid features:**

- Know the exact column count?
  - **Yes**: explicit tracks (`grid-template-columns: 200px 1fr`, `repeat(3, 1fr)`, etc.)
    - Different column sizes (sidebar + main, spanning header)? → `grid-template-areas` for named, readable regions
    - Uniform columns or line-number placement? → `repeat(N, ...)` or named lines
  - **No** (responsive, unknown item count): `repeat(auto-fit, minmax(min, 1fr))`
    - Must last-row items stretch to fill remaining space? → `auto-fit`
    - Must empty last-row tracks hold min size (keeping column ghost slots)? → `auto-fill`
- Need item placement at a specific location?
  - **Yes**: `grid-column: <start> / <end>` or `grid-area: <name>`
  - **No** (spanning tracks only, flow position irrelevant): `grid-column: span <n>`
- Must children inherit parent track sizes (ragged-edge alignment across siblings)?
  - **Yes**: subgrid on the affected axis
    - Variable children per cell? → subgrid on **one axis only**; `grid-auto-rows`/`grid-auto-columns` for the other
    - Fixed child count? → subgrid on both axes is fine
  - **No**: standard grid, no subgrid needed

**Do:**

- Establish a context with `display: grid`.
- Use `grid-template-areas` for complex page layouts: area names self-document, and row/column alignment aids reading.
- Use `repeat(auto-fit, minmax(200px, 1fr))` for responsive card grids stretching filled tracks; use `auto-fill` to keep empty repeated tracks at min size.
- Use `fr` for proportional tracks and `minmax(min, max)` for bounded flexible tracks.
- Position items with `grid-column: span <n>` (span), `grid-column: <start> / <end>` (lines), or `grid-area: <name>` (named regions).
- Use subgrid (`grid-template-columns: subgrid` or `grid-template-rows: subgrid`) to align card-list "ragged edges" (titles, metadata, CTAs across siblings).
- Pair subgrid with a preceding explicit `grid-template-rows`/`-columns` declaration as same-cascade fallback for older browsers.

**Do not:**

- Do not expect `auto-fit`/`auto-fill` track size from item content; it comes from the `repeat()` size argument.
- Do not use `grid-auto-flow: dense` on interactive content: it reorders visually, breaking DOM-order tab flow.
- Do not apply subgrid to both axes with variable child count. Extras land in the last track. Use `grid-auto-rows`/`grid-auto-columns` for the implicit axis.
- Do not confuse `justify-items`/`align-items` (aligns content *within its track*) with `justify-content`/`align-content` (aligns tracks *within the container*); the wrong one silently does nothing.
- Do not use `repeat(auto-fit/auto-fill, ...)` without a definite container `inline-size`: in `display: inline-grid` or unsized flex items there is no width to divide, making track counts unpredictable.

### 3.1 Code example: grid and subgrid

Page shell: `<main class="page-layout">` contains `<header>`, `<aside>`, a `<section class="card-grid">` with `<div class="card">` children, and `<footer>`.

```css
/* Align grid-template-areas in rows and columns for readability. */
.page-layout {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  grid-template-areas:
    "header  header  header"
    "sidebar main    main"
    "footer  footer  footer";
  gap: 1.5rem;
}

header  { grid-area: header; }
aside   { grid-area: sidebar; }
footer  { grid-area: footer; }

.card-grid {
  grid-area: main;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  grid-template-rows: auto 1fr; /* title block, body block */
  gap: 1rem;
}

.card {
  grid-row: span 2;
  display: grid;
  /* Same-cascade fallback: ignored when subgrid is supported. */
  grid-template-rows: auto 1fr;
  grid-template-rows: subgrid;
}
```

## 4 Container queries

Baseline status for Container queries (size): Widely available since 2023-02-14.
Supported: Chrome 105 (Sep 2022), Edge 105 (Sep 2022), Firefox 110 (Feb 2023), Safari 16 (Sep 2022).

Query an ancestor container size/computed style, not the viewport. Model: container queries = component context; media queries = global page layout and user preferences (`prefers-color-scheme`, `prefers-reduced-motion`).

**Do:**

- Establish containment on a wrapper with `container-type: inline-size` (width queries) or `size` (both axes) before querying descendants.
- Name containers with `container-name` (or shorthand `container: card / inline-size`) when nested contexts could collide.
- Use container query units for fluid type and spacing: `cqi`/`cqb` (logical inline/block), `cqw`/`cqh` (physical), `cqmin`/`cqmax`.
- Give a `container-type: size` container a definite `block-size`; otherwise descendants collapse as size containment ignores content.

**Do not:**

- Do not use `block-size` as a `container-type` value; it is invalid. Use `size` for both axes.
- Do not expect child intrinsic size to affect a `container-type` container; it computes as childless once containment is active.
- Do not rely on container query units in descendants of a non-qualifying ancestor; they fall back to the small viewport (`svw`/`svh`).

### 4.1 Code example: fluid typography using container query units

```css
.card-wrapper {
  container: card / inline-size; /* shorthand for container-name / container-type */
}

@container card (inline-size > 400px) {
  .content {
    display: flex;
    gap: 2rem;
  }
}

.title {
  /* Fluid type bound to the container width, not the viewport. */
  font-size: clamp(1rem, 4cqi, 2rem);
}
```

> For component-driven responsive styling patterns, see `size-aware-styling` (via `npx -y modern-web-guidance@latest retrieve "size-aware-styling"`) and `fluid-scaling` (via `npx -y modern-web-guidance@latest retrieve "fluid-scaling"`).

## 5 Native overlays, anchor positioning, and stacking contexts

Baseline status for <dialog>: Widely available since 2022-03-14.
Supported: Chrome 37 (Aug 2014), Edge 79 (Jan 2020), Firefox 98 (Mar 2022), Safari 15.4 (Mar 2022).

Baseline status for Popover: Newly available since 2025-01-27.
Supported: Chrome 116 (Aug 2023), Edge 116 (Aug 2023), Firefox 125 (Apr 2024), Safari 17 (Sep 2023), Safari iOS 18.3 (Jan 2025).

Support for Anchor positioning: Limited availability.
Supported: Chrome 157 (Nov 2026), Edge 157 (Nov 2026), Safari 27 (Sep 2026).
Unsupported: Firefox.

**When to use each overlay primitive:**

- Use `popover` for transient, non-modal UI (flyouts, toasts, tooltips); it lives in the top layer, needing no `z-index` management.
- Use `<dialog>` with `.showModal()` for modal interactions needing focus trapping and an inert backdrop.
- Do not combine `popover` and `.showModal()` on one element; they are mutually exclusive runtime states.

**Anchor positioning (spatial layout of overlays):**

- Use `position-area` (or `anchor()` on insets) and `anchor-size()` to position and size an overlay relative to its trigger.
- Use `position-try-fallbacks` for browser repositioning of overflowing overlays; `flip-block, flip-inline, flip-block flip-inline` is a reasonable default, or define use-case fallbacks.
- Do not mix physical and logical keywords in one `position-area` value. Pick one coordinate system.
- Feature-detect with `@supports (anchor-name: --x)` and provide an absolute-position fallback.

> For full implementation detail, polyfill strategies, and `popover` value reference, see `declarative-dialog-popover-control` (via `npx -y modern-web-guidance@latest retrieve "declarative-dialog-popover-control"`) and `position-aware-tooltips` (via `npx -y modern-web-guidance@latest retrieve "position-aware-tooltips"`). For anchor positioning on dropdowns, flyouts, and tab indicators, see `viewport-aware-dropdowns` (via `npx -y modern-web-guidance@latest retrieve "viewport-aware-dropdowns"`) and `anchor-positioning-tab-underline` (via `npx -y modern-web-guidance@latest retrieve "anchor-positioning-tab-underline"`).

## 6 Overflow tracking and layout stability

Baseline status for scrollbar-gutter: Newly available since 2024-12-11.
Supported: Chrome 94 (Sep 2021), Edge 94 (Sep 2021), Firefox 97 (Feb 2022), Safari 18.2 (Dec 2024).

line-clamp is not natively supported by any major browser yet.

Manage layout shifts, scrollbars, and clipping predictably.

**Do:**

- Use `overflow: auto` so scrollbars appear only on overflow.
- Use `overflow: clip` to clip content **without** a scroll container. Opt into spillover with `overflow-clip-margin`.
- Use `scrollbar-gutter: stable` to reserve scrollbar space and prevent layout shifts when content grows.
- Use `overscroll-behavior: contain` (or `none`) on nested scroll regions (sidebars, modals, lists) to stop scroll chaining into the page. Use `chain` on intermediate wrappers (e.g. swipe-to-reveal tracks) when excess scroll must reach an ancestor without local rubber-band bounce.
- Use `-webkit-line-clamp` + `display: -webkit-box` + `-webkit-box-orient: vertical` for multi-line truncation. Despite the prefix, this pattern is fully specified and not deprecated. Add unprefixed `line-clamp`; unsupported browsers ignore it harmlessly.
- For single-line text (labels, table cells, file names), see `single-line-overflow` (via `npx -y modern-web-guidance@latest retrieve "single-line-overflow"`) for on-demand truncation/full-text reveal without UX friction.

**Do not:**

- Do not use `overflow: scroll` when `auto` works; `scroll` forces scrollbars even with nothing to scroll.
- Do not use `overflow: hidden` only to clip; it creates a programmatically scrollable container.

```css
.scrollable-list {
  max-block-size: 400px;
  overflow-y: auto;
  scrollbar-gutter: stable;       /* Reserve scrollbar space. */
  overscroll-behavior: contain;   /* No scroll chaining into the page. */
}

.snippet {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  line-clamp: 3;                  /* Ignored where unsupported. */
  overflow: clip;
}
```

> For `overflow: clip` and `overflow-clip-margin` in depth, see `overflow-clipping-control` (via `npx -y modern-web-guidance@latest retrieve "overflow-clipping-control"`). For nested scroll handoff with `overscroll-behavior: chain` in swipe-to-reveal UI, see `swipe-to-reveal` (via `npx -y modern-web-guidance@latest retrieve "swipe-to-reveal"`). For scrollbar color, sizing, and theming, see `customize-scrollbar-color-and-thickness` (via `npx -y modern-web-guidance@latest retrieve "customize-scrollbar-color-and-thickness"`), `dark-mode` (via `npx -y modern-web-guidance@latest retrieve "dark-mode"`), and `adapt-scrollbar-to-contrast-preferences` (via `npx -y modern-web-guidance@latest retrieve "adapt-scrollbar-to-contrast-preferences"`).

## 7 Viewport mechanics and track distribution

Baseline status for Small, large, and dynamic viewport units: Widely available since 2022-12-05.
Supported: Chrome 108 (Nov 2022), Edge 108 (Dec 2022), Firefox 101 (May 2022), Safari 15.4 (Mar 2022).

- Use `dvh`/`dvw` for mobile layout containers that must account for browser UI shifts (URL bar collapse/expand).
- Do not use `100vw` for full-width layout; it ignores scrollbar width and causes horizontal overflow. Use `100%`, `100dvw`, or `100svw` instead.

> For the responsive design entry point (dynamic viewport units, reserving space for media, fluid typography), see `responsive-design` (via `npx -y modern-web-guidance@latest retrieve "responsive-design"`).

## 8 Grid lanes (aka masonry)

Support for Grid lanes: Limited availability.
Supported: Safari 27.2 (Oct 2026).
Unsupported: Chrome, Edge, Firefox.

The spec is in development as "grid lanes" (e.g. `display: grid-lanes`). Earlier prototypes used `grid-template-rows: masonry`.

**Do:**

- Use grid with `grid-auto-flow: dense` for tight packing today, accepting that DOM order may not match visual order.
- Use multi-column (`columns: 3; column-gap: 1rem`) for content-heavy masonry-like flow when items are document fragments, not equal-weight cards.
- Treat `grid-template-rows: masonry` as progressive enhancement only. Feature-detect with `@supports`.

**Do not:**

- Do not ship `grid-template-rows: masonry` as a hard requirement until your Baseline target catches up.

```css
.gallery       { columns: 3 200px; column-gap: 1rem; }
.gallery > *   { break-inside: avoid; margin-block-end: 1rem; }

@supports (grid-template-rows: masonry) {
  .gallery {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
    grid-template-rows: masonry;
    gap: 1rem;
    columns: unset;
  }
}
```
