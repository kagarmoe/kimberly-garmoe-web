# Position Aware Tooltips
With CSS Anchor Positioning, browser can automatically "flip" tooltip/popover to fallback position before viewport overflow. Then may want to restyle positioned content, e.g. To reposition arrow pointing from content to anchor. Anchored Container Queries solve this: Query element's active positioning state and apply styles accordingly. For general anchored dropdown and flyout positioning with viewport collision flipping (without directional arrow restyling), see `viewport-aware-dropdowns` (via `npx -y modern-web-guidance@latest retrieve "viewport-aware-dropdowns"`).
## The problem
Imagine tooltip appears above its anchor by default, with "down" arrow at bottom. If user scrolls and tooltip flips *below* anchor, arrow now points wrong way and sits on wrong side of tooltip.
## The solution: Anchored Container Queries
Set `container-type: anchored` on positioned element to make it query container knows its anchor-positioned state. Use `@container anchored()` to update its descendants/pseudo-elements.
### 1. Create the tooltip and trigger
Use Popover API to create tooltip. Invoking popover via `popovertarget` automatically creates implicit anchor connection with trigger button, so no explicit `anchor-name`/`position-anchor` is required.
```html
<button popovertarget="tooltip" id="anchor" aria-describedby="tooltip">anchor</button>
<div id="tooltip" popover role="tooltip"></div>
```
Reset popover inset and margin styles for anchor positioning, but only if anchor positioning is supported.
```css
@supports (anchor-name: --my-anchor) {
  [popover] {
    inset: auto;
    margin: unset;
  }
}
```
### 2. Set up the container
Apply `container-type: anchored` to positioned element. It must define `position-try-fallbacks` to let flipping behavior.
```css
#tooltip {
  position: fixed;
  position-area: block-start;
  position-try-fallbacks: flip-block;

  /* Enable anchored container queries */
  container-type: anchored;
}
```
### 3. Style based on the fallback
Use `@container anchored(fallback: <value>)` to apply styles when specific fallback is active. Like all container queries, `@container` styles only descendants of container. A common arrow strategy uses `::before` and `::after` pseudo-elements, treated as descendants and directly styleable. To style tooltip itself (step 4), add child element and create arrow in its `::before` pseudo-element.
```html
<div id="tooltip" popover role="tooltip">
  <div class="tooltip-content">Tooltip</div>
</div>
```

```css
.tooltip-content::before {
  /* Default "down" arrow for the 'top' position */
  content: "▼" / "";
  position: absolute;
  inset-block-end: 0;
  inset-inline-start: 1rem;
}

/* Update to an "up" arrow when the 'flip-block' fallback (bottom) is active */
@container anchored(fallback: flip-block) {
  .tooltip-content::before {
    content: "▲" / "";
    inset-block-start: 0;
    inset-block-end: auto;
  }
}
```
## 4. Styling the container itself
To change properties on container itself (like `margin`/`background-color`) when it flips, use inner wrapper element.
1. Apply `container-type: anchored` to outer positioned element.
2. Target inner element inside `@container` block.
```css
@container anchored(fallback: flip-block) {
  .tooltip-content {
    border-radius: 0 0 .5rem .5rem;
    margin-block-start: 0.25rem;
  }
}
```
## 5. Styling the inner container (optional)
For particularly long tooltip text, use inner container so visible tooltip always fits between trigger control and viewport side. Example below does this when flipping tooltip content on block axis with `position-try: flip-block`.
```html
<button popovertarget="tooltip" id="anchor" aria-describedby="tooltip">anchor</button>
<div id="tooltip" popover role="tooltip">
  <div class="tooltip-content-inner"></div>
</div>
```

```css
.tooltip-content-inner {
  max-block-size: calc(50dvb - var(--trigger-height));
  overflow-block: auto;
} 
```
## Best practices
- Prefer logical fallbacks: Use `flip-block` and `flip-inline` in `position-try-fallbacks` for simpler queries handle RTL and other writing modes automatically.
- Use pseudo-elements for arrows: Tooltip arrows are decorative and fit `::before`/`::after`, styleable via anchored container queries without extra DOM.
## Accessibility considerations
Tooltips may obscure controls receiving focus, failing WCAG 2.4.11 Focus Not Obscured (Minimum) (Level AA), since focused items can't be completely obscured. No generic guidance fully mitigates this; consider adjusting tooltip position/presence. Keyboard navigation doesn't close `popover=auto` tooltip, so ensure tooltips don't obscure interactive elements receiving keyboard focus. If tooltip is likely to obscure interactive element on focus, move tooltip to prevent obscured focus, dismiss it when no longer relevant.
## Fallback strategies
Anchor position container queries: Limited availability. Support: Chrome 143 (Dec 2025) and Edge 143 (Dec 2025). No support: Firefox and Safari. Positioning arrow from applied fallback is progressive enhancement; there is no other way to react to fallback position. To hide arrow in browsers without anchor position container queries, test CSS support with `@supports (container-type: anchored)`.
```css
@supports (container-type: anchored) {
  .tooltip-content::before {
    content: "▼" / "";
  }
}
```
### Fallbacks & browser support for Popover
Baseline for Popover: Newly available since 2025-01-27. Support: Chrome 116 (Aug 2023), Edge 116 (Aug 2023), Firefox 125 (Apr 2024), Safari 17 (Sep 2023), and Safari iOS 18.3 (Jan 2025). Popover API is mostly progressive enhancement, but its defining behaviors — top-layer promotion, light-dismiss, and `popovertarget` invocation — have no CSS-only equivalent. Older browsers need polyfill/manual fallback. Polyfill: For `popover` attribute in older browsers, conditionally load [`@oddbird/popover-polyfill`](https://github.com/oddbird/popover-polyfill). MANDATORY: Detect `popover` property on `HTMLElement.prototype`, and load polyfill only when native support is missing — not unconditionally. With bundler/import map:
```js
// MANDATORY: Feature detect 'popover' on HTMLElement.prototype.
if (!Object.hasOwn(HTMLElement.prototype, "popover")) {
  import("@oddbird/popover-polyfill");
}
```
Without package manager, import from CDN, e.g. `"https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js"`. Polyfill caveats:
- Do NOT use `popover` IDL attribute in code may run before polyfill fully loads. It won't mirror as attribute, popover won't be detected by polyfill, and property will shadow polyfill's accessor forever. Use `setAttribute()`/`removeAttribute()` instead.
- Styling caveat: Polyfill cannot define real `:popover-open` pseudo-class, so it applies `.\:popover-open` class instead. MANDATORY: Combine both with `:is()`/`:where()`, otherwise browsers lacking `:popover-open` discard entire rule:
```css
[popover]:is(:popover-open, .\:popover-open) {
  display: block;
}
```
Polyfill patches `querySelector`, `querySelectorAll`, `matches`, and `closest` on documents and elements to match `.\:popover-open` when `:popover-open` is queried, so no must list both.
```js
// Good:
const isOpen = element.matches(':popover-open');
// Bad:
const isOpen = element.matches(':popover-open, .\:popover-open');
```
To prevent popovers showing before polyfill loads, hide them with CSS:
```css
@supports not selector(:popover-open) {
  [popover]:not(.\:popover-open) {
    display: none;
  }
}
```
Browsers without Popover API support lack anchor positioning, so tooltip appears in center of screen.