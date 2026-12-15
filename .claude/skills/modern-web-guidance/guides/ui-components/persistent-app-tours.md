# Creating Persistent App Tours
Onboarding tours need overlays persist while users interact with highlighted features. Unlike auto popovers, manual popovers don't close when user clicks elsewhere. Combine `popover="manual"` with CSS Anchor Positioning for non-modal, tethered tour steps introduce new/updated content. Popovers have no explicit relationship, so dismissing first doesn't assume user must move at once to second; they can learn about related feature when they navigate to page section.
## Recommended Implementation
### HTML
```html
<div id="feature-target">Highlight this feature</div>

<dialog id="tour-step" popover="manual" aria-labelledby="tour-title">
  <!-- Assume an <h1> precedes this element in the full document outline -->
  <h2 id="tour-title">Start a review</h2>
  <p>Begin the process by starting a review of the submitted document.</p>
  <button popovertarget="tour-step" popovertargetaction="hide">Got it</button>
</dialog>
```
### CSS
```css
#feature-target {
  anchor-name: --feature-target;
}

#tour-step {
  popover: manual;
  position-anchor: --feature-target;
  position-area: right center;
  inset: auto;
  margin: 1rem;
  padding: 1rem;
  border: 1px solid blue;
  border-radius: 0.5rem;
  background: aliceblue;
}
```
### JavaScript
```javascript
const tourStep = document.getElementById('tour-step');
tourStep.showPopover();

// At this point, as this is an initial onboarding tour popover, set the rest of the document to be inert. Ensure that the onboarding modal popover is not a child of this element, otherwise it too will be rendered inert and therefore inaccessible.
// Ensure that inert is removed once the initial onboarding tour has finished
const main = document.querySelector("main");
main.inert = true;

// MANDATORY: Programmatically route focus into the non-modal popover so keyboard/assistive technology users immediately perceive the new context
tourStep.querySelector('button').focus();
```
## Implementation Guidelines
* MANDATORY: Use `popover="manual"` to keep tour step from closing accidentally during user interaction.
* MANDATORY: Add `role="dialog"` to container and link its heading via `aria-labelledby`.
* MANDATORY: Move programmatic focus inside popover at once after opening to prevent focus abandonment.
* DO use CSS Anchor Positioning to tether tour step to specific feature being explained.
* DO give explicit "Close"/"Next" button in popover with `popovertargetaction="hide"`.
## Accessibility considerations
Popovers must give enough context to be understood independently. DON'T make content heavily reliant on outside content. E.g., "New feature. Click here" relies on visual information people may lack/cannot access (especially when outside content is `inert`). "New chat functionality. Start chat to review items with fellow members" is easier to understand in isolation. Tour popovers should start with heading for context and screen reader navigation when non-modal. Focus must not move to these popovers on page load, to prevent confusion from hijacking focus: users likely have their own goal; treat new-feature tours as supplemental, not distracting. Keep information supplemental: position popover in DOM immediately before related functionality/control, helping screen reader users identify relationship when reading page. On dismissal, move focus to related control/functionality. Popover content must scale and stay visible with text resized to 200% (WCAG 1.4.4 Resize Text, Level AA), stay visible with CSS text styling/spacing adjustments (1.4.12 Text Spacing, Level AA), and stay visible/accessible at 320 by 256 CSS pixels (1.4.10 Reflow, Level AA). Non-modal popovers may obscure focused controls, failing WCAG 2.4.11 Focus Not Obscured (Minimum) (Level AA), since focused items can't be completely obscured. No generic guidance fully mitigates this; consider adjusting tooltip position/presence. Ensure tooltips don't obscure interactive elements receiving keyboard focus. If likely to obscure on focus, move tooltip to prevent obscured focus, dismiss when no longer relevant.
## Fallback strategies
### Fallbacks & browser support for Popover
Popover: Newly available since 2025-01-27. Support: Chrome 116 (Aug 2023), Edge 116 (Aug 2023), Firefox 125 (Apr 2024), Safari 17 (Sep 2023), and Safari iOS 18.3 (Jan 2025). Popover API is mostly progressive enhancement, but its defining behaviors — top-layer promotion, light-dismiss, and `popovertarget` invocation — have no CSS-only equivalent. Older browsers need polyfill/manual fallback. Polyfill: For `popover` attribute in older browsers, conditionally load [`@oddbird/popover-polyfill`](https://github.com/oddbird/popover-polyfill). MANDATORY: Detect `popover` property on `HTMLElement.prototype`, and load polyfill only when native support is missing — not unconditionally. With bundler/import map:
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
Polyfill patches `querySelector`, `querySelectorAll`, `matches`, and `closest` on documents and elements to match `.\:popover-open` when `:popover-open` is queried, so don't need both.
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
### Fallbacks & browser support for Anchor positioning
Anchor positioning: Limited availability. Support: Chrome 157 (Nov 2026), Edge 157 (Nov 2026), and Safari 27 (Sep 2026). No support: Firefox. Without CSS Anchor Positioning, tethered elements like `[popover]` overlays fall back to default user-agent placement (centered in viewport for popovers). Depending on whether spatial tethering is required, conditionally load polyfill/gate positioning rules with `@supports`.
#### Option 1: Polyfill (`@oddbird/css-anchor-positioning`)
When positioned element must stay spatially tethered to its trigger in unsupported browsers, conditionally load `@oddbird/css-anchor-positioning` package. MANDATORY: Feature-detect support with `CSS.supports("anchor-name: --a")` (or `"anchorName" in CSSStyleDeclaration.prototype`), and load polyfill only when native support is missing — not unconditionally. With bundler/import map:
```js
// MANDATORY: Feature-detect anchor positioning support before loading the polyfill.
if (!CSS.supports("anchor-name: --a")) {
  import("@oddbird/css-anchor-positioning");
}
```
Without bundler, import from CDN inside `<script type="module">`:
```html
<!-- MANDATORY: Conditionally install the anchor positioning polyfill -->
<script type="module">
  if (!CSS.supports("anchor-name: --a")) {
    import("https://unpkg.com/@oddbird/css-anchor-positioning");
  }
</script>
```
Polyfill caveats:
- No implicit anchors: Polyfill doesn't support implicit anchor associations (like those from `popovertarget`, `commandfor`, `interestfor`, `showPopover({ source })`). MUST set unique explicit `anchor-name` on each trigger and matching `position-anchor` on positioned element.
- No `position-area` with `position-try-fallbacks`: Polyfill doesn't support `position-area` with `position-try-fallbacks`. For elements needing fallbacks, position with `anchor()` functions on inset properties (`top`, `left`, `right`, `bottom`) and `inset: auto` not `position-area`.
- Do not wrap polyfilled rules in `@supports`: Browsers without native anchor positioning evaluate `@supports (position-area: ...)` and `@supports (anchor-name: --a)` to `false` and discard block before polyfill processes it.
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
If don't ship polyfill, DO NOT set `inset: auto`/`margin: 0` unconditionally on `[popover]` with `position-area`/`anchor()`. Without anchor positioning, `inset: auto` overrides user-agent centering (`inset: 0; margin: auto`) while `position-area` is ignored, leaving popover at `(0, 0)`/overlapping its trigger. Instead, gate `inset: auto` and `margin: 0` inside `@supports` for positioning feature (e.g. `@supports (position-area: block-end)`/`@supports (top: anchor(bottom))`) so unsupported browsers keep default centered popover placement, give matching `@supports not (...)` fallback layout (like fixed bottom sheet):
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
