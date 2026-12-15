# Viewport-Aware Dropdowns

A revealed action panel or popover button group adds functionality with minimal space, but must stay tethered to a trigger and adapt to viewport constraints. Traditionally, complex JavaScript libraries (such as Popper.js or Floating UI) calculated positions and collisions.

CSS Anchor Positioning handles these relationships declaratively in CSS with optimized performance. Browsers manage positioning and overflow natively.

> [!NOTE]
> This guide shows anchor-positioning and popover mechanics. It does not prescribe an accessible UI pattern. The trigger and panel below are a plain button-revealing-a-button-group. For a true ARIA menu (`role="menu"` with arrow keys), a combobox, a disclosure widget, or another named pattern, layer its full semantics and keyboard contract on top of these positioning techniques.

### 1. Define the Button and Panel Relationship

First, create a trigger button that opens the overlay container with the Popover API.

MANDATORY Accessibility Distinction: This pattern models a button group revealed inside a popover, not a true ARIA menu. Do not apply `role="menu"` or `role="menuitem"` unless you fully implement the matching keyboard navigation contract (such as spatial arrow-key navigation between items). Do not add `aria-haspopup` to the trigger either: its value (`menu`, `listbox`, `tree`, `grid`, or legacy `true`) promises a matching target role, which this pattern does not.

```html
<button popovertarget="action-panel">
  Open Actions
</button>
<!-- Use the Popover API (`popover="auto"`) for the overlay to ensure it is placed in the top layer and handled accessibly by the browser. -->
<div id="action-panel" popover="auto" class="panel">
  <button class="action-item" type="button">Edit</button>
</div>
```

This creates an *implicit* anchor association between button and panel, so the panel positions relative to the button without `anchor-name` or `position-anchor`.

### 2. Positioning with `position-area`

Use `position-area` instead of manual `top`/`left` offsets to place the target on a 3x3 grid around the anchor.

```css
.panel {
  /* 
     Position the panel below the anchor (block-end), 
     aligned to the start of the anchor and spanning to its end (span-inline-end).
  */
  position-area: block-end span-inline-end;
  
  /* Reset insets to allow the grid to take control */
  inset: auto;
}
```

Prefer logical keywords (`span-inline-end`, `block-start`) over physical ones (`left`, `top`) for automatic RTL and writing-mode support.

MANDATORY: Do not mix physical and logical keywords in `position-area`.

### 3. Implement Edge-Resilience (Fallbacks)

To stop the panel being cut off at the screen edge, define "try tactics" the browser tries if the default position overflows.

```css
.panel {
  /* 
     If the panel overflows the bottom, flip it to the top (flip-block).
     If it overflows the inline edges, flip it horizontally (flip-inline).
     If it overflows both (e.g., in a corner), flip on both axes (flip-block flip-inline).
  */
  position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline;
}
```

For an arrow or border that restyles for the chosen fallback position, see `position-aware-tooltips` (via `npx -y modern-web-guidance@latest retrieve "position-aware-tooltips"`). For declarative dialog and popover invocation without JavaScript, see `declarative-dialog-popover-control` (via `npx -y modern-web-guidance@latest retrieve "declarative-dialog-popover-control"`).

## Fallback strategies

### Fallbacks & browser support for Popover

Popover: Newly available (Baseline 2025-01-27). Chrome 116 (Aug 2023), Edge 116 (Aug 2023), Firefox 125 (Apr 2024), Safari 17 (Sep 2023), Safari iOS 18.3 (Jan 2025).

The Popover API is mostly progressive enhancement, but top-layer promotion, light-dismiss, and `popovertarget` invocation have no CSS-only equivalent. Older browsers need a polyfill or manual fallback.

Polyfill: To support `popover` in old browsers, conditionally load [`@oddbird/popover-polyfill`](https://github.com/oddbird/popover-polyfill). MANDATORY: Feature detect `popover` on `HTMLElement.prototype`. Load it only when native support is missing; never unconditionally.

With a bundler or import map:

```js
// MANDATORY: Feature detect 'popover' on HTMLElement.prototype.
if (!Object.hasOwn(HTMLElement.prototype, "popover")) {
  import("@oddbird/popover-polyfill");
}
```

Without a package manager, import from a CDN, e.g. `"https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js"`.

Polyfill caveats:
- Do NOT use the `popover` IDL attribute before the polyfill fully loads. It is not mirrored, the polyfill misses the popover, and the property shadows the polyfill accessor permanently. Use `setAttribute()`/`removeAttribute()`.
- Styling caveat: The polyfill cannot define the real `:popover-open` pseudo-class; it applies `.\:popover-open`. MANDATORY: Combine both with `:is()` or `:where()`, or browsers without `:popover-open` discard the whole rule:

```css
[popover]:is(:popover-open, .\:popover-open) {
  display: block;
}
```

The polyfill patches `querySelector`, `querySelectorAll`, `matches`, and `closest` on documents and elements to match `.\:popover-open` when `:popover-open` is queried, so do not list both.

```js
// Good:
const isOpen = element.matches(':popover-open');
// Bad:
const isOpen = element.matches(':popover-open, .\:popover-open');
```

To hide popovers before the polyfill loads, use CSS:

```css
@supports not selector(:popover-open) {
  [popover]:not(.\:popover-open) {
    display: none;
  }
}
```

### Fallbacks & browser support for Anchor positioning

Anchor positioning: Limited availability. Chrome 157 (Nov 2026), Edge 157 (Nov 2026), Safari 27 (Sep 2026). Unsupported: Firefox.

Without Anchor Positioning, tethered overlays such as `[popover]` use default user-agent placement (centered for popovers). For spatial tethering, conditionally load the polyfill or gate rules with `@supports`.

#### Option 1: Polyfill (`@oddbird/css-anchor-positioning`)

When the positioned element must stay tethered in unsupported browsers, conditionally load `@oddbird/css-anchor-positioning`.

MANDATORY: Feature-detect via `CSS.supports("anchor-name: --a")` (or `"anchorName" in CSSStyleDeclaration.prototype`). Load it only when native support is missing; never unconditionally.

With a bundler or import map:

```js
// MANDATORY: Feature-detect anchor positioning support before loading the polyfill.
if (!CSS.supports("anchor-name: --a")) {
  import("@oddbird/css-anchor-positioning");
}
```

Without a bundler, import from a CDN in a `<script type="module">`:

```html
<!-- MANDATORY: Conditionally install the anchor positioning polyfill -->
<script type="module">
  if (!CSS.supports("anchor-name: --a")) {
    import("https://unpkg.com/@oddbird/css-anchor-positioning");
  }
</script>
```

Polyfill caveats:
- No implicit anchors: The polyfill does not support implicit anchor associations (from `popovertarget`, `commandfor`, `interestfor`, or `showPopover({ source })`). You MUST set a unique explicit `anchor-name` on each trigger and matching `position-anchor` on the positioned element.
- No `position-area` with `position-try-fallbacks`: The polyfill does not support `position-area` with `position-try-fallbacks`. For polyfilled elements needing fallbacks, position with `anchor()` on inset properties (`top`, `left`, `right`, `bottom`) and `inset: auto` instead of `position-area`.
- Do not wrap polyfilled rules in `@supports`: Browsers without native anchor positioning evaluate `@supports (position-area: ...)` and `@supports (anchor-name: --a)` to `false` and discard the block before the polyfill processes it.

```css
.trigger {
  /* MANDATORY: Each trigger and positioned element pair must share a unique anchor name. */
  anchor-name: --my-trigger;
}

[popover].anchored-overlay {
  position-anchor: --my-trigger;
  /* MANDATORY: Use anchor() on inset properties rather than position-area when using the polyfill on elements needing position-try-fallbacks. */
  inset: auto;
  top: anchor(bottom);
  left: anchor(left);
  margin: 0;
}
```

#### Option 2: Progressive enhancement with `@supports` (no polyfill)

Without the polyfill, DO NOT set `inset: auto` or `margin: 0` unconditionally on a `[popover]` relying on `position-area` or `anchor()`. In browsers without anchor positioning, `inset: auto` overrides user-agent centering (`inset: 0; margin: auto`) while the browser ignores `position-area`. The popover then sits at `(0, 0)` or overlaps its trigger.

Instead, gate `inset: auto` and `margin: 0` inside `@supports` for the feature used (e.g. `@supports (position-area: block-end)` or `@supports (top: anchor(bottom))`). Unsupported browsers keep default centered placement. Optionally, provide a matching `@supports not (...)` layout (e.g. a fixed bottom sheet):

```css
@supports (position-area: block-end) {
  [popover].anchored-overlay {
    inset: auto;
    margin: 0;
    position-area: block-end span-inline-end;
    position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline;
  }
}

@supports not (position-area: block-end) {
  /* Optional: override default popover centering with a fixed bottom bar */
  [popover].anchored-overlay {
    position: fixed;
    inset: auto 0 0 0;
    width: auto;
    margin: 0;
  }
}
```

