# Interest Triggered Action Previews
Previewing user actions before commit can help. Interest invokers are experimental web platform feature declaratively creates interest relationships between interest source (e.g. Button/link) and interest target. Once established, developers can respond to interest and loss of interest with CSS and JavaScript. Here, use `interest` and `loseinterest` events to preview effects for interest target. Interest Triggered Action Previews aren't for additional information; use them only for secondary information available elsewhere in UI, on selection of control doesn't submit. Information in these previews may be unavailable to some people, especially assistive technology users, so they MUST NOT be only way to access information.
## How to implement
Create interest relationship with `interestfor` on button/link (interest source). Attribute takes ID reference to another element (interest target). An interest source can have only one interest target; interest target can have many interest sources.
```html
<!-- MANDATORY: interest relationships must be established with the `interestfor` attribute on a button or a link -->
<button interestfor="interestingElement" data-effect="A">Some effect</button>
<button interestfor="interestingElement" data-effect="B">Some other effect</button>
<div id="interestingElement">Something interesting</div>
```
Use `interest` and `loseinterest` events to preview effects for interest target. Both are `InterestEvent`S with `source` property: Element with `interestfor` attribute.
```javascript
interestingElement.addEventListener("interest", event => {
  // Apply the preview based on `event.source`
  event.target.dataset.preview = event.source.dataset.effect;
});

interestingElement.addEventListener("loseinterest", event => {
  // Unapply the preview
  delete event.target.dataset.preview;
});
```
> [!NOTE]
> Don't announce interest-driven previews via live region. Interest triggers from moving pointer over page/tabbing through nearby buttons, so apply/unapply announcements become noise drowning out content users care about. Preview itself is affordance; users who perceive it benefit, and those who cannot don't benefit from verbal echo like "Previewing effect: A". If genuinely need announcement for specific case, test it carefully with users. Select active interest sources and targets with CSS `:interest-source` and `:interest-target` pseudo-selectors.
```css
/* Styles to apply when the effect is being previewed */
:interest-source {}
:interest-target {}
```
Set interest invoker's (element with `interestfor`) start and end delay with `interest-delay-start` and `interest-delay-end`, shorthand `interest-delay` property.
```css
[interestfor] {
  interest-delay-start: 0.2s;
  interest-delay-end: 0.1s;
}
```
### Fallback strategies
### Fallbacks & browser support for Interest invokers
Interest invokers: Limited availability. Support: Chrome 149 (Jun 2026) and Edge 149 (Jun 2026). No support: Firefox and Safari. Conditionally polyfill Interest invokers with `interestfor` polyfill package from NPM. Prefer bundling over CDN. MANDATORY: Feature detect `interestForElement` on `HTMLButtonElement.prototype`; load polyfill only when native support is missing.
```html
<script type="module">
  if (!("interestForElement" in HTMLButtonElement.prototype)) {
    // CDN link only used for example, prefer bundling.
    await import("https://unpkg.com/interestfor@latest");
  }
</script>
```
### CSS Polyfill Caveats
With polyfill, CSS API changes slightly for missing native pseudo-class and property support:
- Pseudo-classes: Polyfill cannot define real `:interest-source` and `:interest-target` pseudo-classes; it applies `.interest-source` and `.interest-target` classes instead. MANDATORY: Combine with `:is()` to support native and polyfilled states.
```css
/* Styles to apply when the effect is being previewed */
:is(:interest-source, .interest-source) { /* ... */ }
:is(:interest-target, .interest-target) { /* ... */ }
```
- CSS Properties: For `interest-delay`, `interest-delay-start`, and `interest-delay-end`, polyfill needs CSS variables; it cannot read custom properties directly in all browsers.
```css
/* Adjust the start and end delay for interest invokers */
[interestfor] {
  --interest-delay-start: 0.2s;
  interest-delay-start: var(--interest-delay-start);
  --interest-delay-end: 0.1s;
  interest-delay-end: var(--interest-delay-end);
}
```
Set initial delay to `0s` when interest-triggered popover is already open and users may move quickly through many triggers.
```css
.container:has([interestfor]:is(:interest-source, .interest-source)) [interestfor] {
  --interest-delay-start: 0s;
}
```