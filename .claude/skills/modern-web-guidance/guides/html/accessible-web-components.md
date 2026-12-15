# Accessible Web Components

Shadow boundary changes semantics and ARIA. Two failures dominate: missing semantics in shadow tree, and ARIA references silently broken because they cannot cross shadow roots.

Start from semantic markup: use real `<button>`, `<nav>`, `<ul>` in template so most semantics are free, and reserve `ElementInternals`/ARIA for gaps.

## Default semantics via the ElementInternals ARIA mixin

Set custom element's role and ARIA state in JS through `ElementInternals`, not host ARIA attributes.
```javascript
class ToggleSwitch extends HTMLElement {
  #internals;
  constructor() {
    super();
    this.#internals = this.attachInternals();
    this.#internals.role = 'switch';          // default role, no host attribute needed
    this.#internals.ariaChecked = 'false';    // exposed to the accessibility tree
    this.addEventListener('click', () => this.toggle());
    this.addEventListener('keydown', (e) => {
      if (e.key === ' ') { e.preventDefault(); this.toggle(); }
    });
  }
  connectedCallback() {
    // Put the host in the tab order on connect (setting tabIndex in the constructor throws on createElement).
    if (!this.hasAttribute('tabindex')) this.tabIndex = 0;
  }
  toggle() {
    const on = this.#internals.ariaChecked !== 'true';
    this.#internals.ariaChecked = String(on);
  }
}
customElements.define('toggle-switch', ToggleSwitch);
```


## Focus management and `delegatesFocus`

- When host element is interactive control and carries role/state via `ElementInternals` (like `ToggleSwitch` above), put host in tab order in `connectedCallback` (`if (!this.hasAttribute('tabindex')) this.tabIndex = 0` — never in constructor, which throws on `document.createElement`) so focus lands on host and assistive technology announces role and state. Do not set `tabindex` on static, non-interactive components (callouts, cards).
- Attach shadow root with `delegatesFocus: true` when component wraps internal focusable control owning semantics (or on form-associated custom element with `static formAssociated = true`). Host focus (and associated `<label>` clicks for form-associated elements) then forwards to first focusable child, and `:focus` matches host. Do not combine `delegatesFocus: true` with host role/state, or focus lands on inner element and skips host state.
- For roving focus or moving focus into newly revealed region, give target `tabindex="-1"` and call `.focus()`; make programmatically-focusable targets explicit rather than relying on tab order.

## ARIA relationships across shadow roots

- MANDATORY: `id` referenced by `aria-labelledby`, `aria-describedby`, `aria-controls`, etc. Resolves only within referencing element's own tree. Light DOM `id` attribute cannot point at `id` inside shadow tree, and vice versa; reference is silently ignored.
- To cross boundary, use reflected ARIA *element* properties (e.g. `ariaLabelledByElements`, `ariaDescribedByElements`), which take direct JS element references, not ids. They resolve outward: element in shadow tree can point at Light DOM or ancestor-tree target (including slotted content), so Light DOM content can label shadow-internal control, which `id` references cannot express.
- They do not resolve inward: element cannot reference into descendant shadow tree (a host cannot be labeled by its own shadow content). For that direction, emerging Reference Target mechanism is standards direction, not yet broadly available.
- When relationship cannot be expressed either way, keep it in one tree (render label there) or use `aria-label` instead of `id` reference.

## Fallback strategies

Baseline status for ARIA attribute reflection: Widely available. It's been Baseline since 2023-10-24.
Supported by: Chrome 103 (Jun 2022), Edge 103 (Jun 2022), Firefox 119 (Oct 2023), and Safari 16.4 (Mar 2023).

Without `ElementInternals` ARIA mixin, set role and ARIA state as host attributes instead (`this.setAttribute('role', 'switch')`). It works everywhere, but puts DOM attributes in reach of consumer overrides.

Baseline status for api.Element.ariaLabelledByElements capability: Newly available. It's been Baseline since 2025-04-04.
Supported by: Chrome 135 (Apr 2025), Edge 135 (Apr 2025), Firefox 136 (Mar 2025), and Safari 16.4 (Mar 2023).

Without reflected ARIA *element* properties, use `id`-based `aria-*` attributes for same-tree relationships. Cross-boundary label has no `id`-based equivalent; fall back to `aria-label`.
