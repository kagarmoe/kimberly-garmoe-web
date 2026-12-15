# Custom Elements

A custom element is a class registered to a tag name via `customElements.define()`. Registration and basic lifecycle are well known; these rules cover commonly misimplemented parts.

A custom element has no role or keyboard behavior. That is fine when content carries meaning (e.g. a layout wrapper around headings and text). For semantics or keyboard support, use native elements such as `<button>` in its template, or give it a role and ARIA state via `ElementInternals` plus focus handling, as in `accessible-web-components` (via `npx -y modern-web-guidance@latest retrieve "accessible-web-components"`). For decorative content, hide it with `aria-hidden="true"`.

## Lifecycle: the parts that get implemented wrong

Callbacks are well documented. These misconceptions cause bugs:

- **`connectedCallback` can run more than once.** It fires on every insertion, so moves re-run it. Make setup idempotent; do not assume one first run.
- **`connectedMoveCallback` skips disconnect/reconnect on a move.** With `Node.moveBefore()`, it fires *instead of* `disconnectedCallback` → `connectedCallback`, so state, focus, and iframe/media playback survive. Define it when setup or teardown is expensive or observably re-runs.
- **Tear down in `disconnectedCallback`.** Remove global listeners, timers, and observers or you leak. The element may re-insert, so do not treat teardown as permanent.
- **Call `super()` first in the constructor and do not depend on the full DOM.** Calling `super()` after touching `this` throws `ReferenceError`. Attributes are usually (not always) present; long child lists may not finish parsing. Use `connectedCallback` for one-shot init, `slotchange` for direct children, and `attributeChangedCallback` for attributes. `connectedCallback` may fire before all children parse; do not ignore later `slotchange` / `attributeChangedCallback` calls.
- **`attributeChangedCallback` fires only for `observedAttributes`,** and should stay cheap for attributes that do not affect output.
- **Lifecycle hooks and `observedAttributes` snapshot at registration.** `customElements.define()` reads both once. Adding a hook or extending `observedAttributes` on the class *after* the call is silently ignored. In particular, `attributeChangedCallback` never fires unless `observedAttributes` was present at `define()` time.

## Upgrade timing and `:defined`

An element can exist in the DOM *before* its class registers (server-rendered HTML, or a late script). Until defined it is an inert `HTMLElement` with none of your behavior. When `customElements.define()` runs, the browser **upgrades** all matching existing elements, running their constructor and `connectedCallback`.

Models often miss two consequences:

1. **Attributes and children may already be present** when your constructor/`connectedCallback` runs on upgrade. Read existing attributes in `connectedCallback` to sync initial state. Never assume an empty start.
2. **Children may still be missing** in `connectedCallback`. The HTML parser can yield mid-parse of long child lists, so the callback sometimes runs before all children attach. See the constructor bullet in *Lifecycle* for the pattern (`slotchange` + `attributeChangedCallback`).

Hide undefined elements to avoid flash of unstyled content, but **fail open** so content stays reachable if the script never loads. Use `visibility: hidden`, which removes content from tab order and the accessibility tree (`opacity: 0` alone leaves focusable descendants invisible in tab order; WCAG 2.4.7 Focus Visible). Animate `visibility` back with a delay so the element reveals after a timeout even when never upgraded. `visibility` switches, not fades; for a fade-in, add `opacity: 0` and animate with `visibility`. Opacity is optional:

```css
my-element:not(:defined) {
  visibility: hidden;
  opacity: 0; /* Optional: fades the element in as it becomes visible. */
  /* Reveal anyway after 2s, so a failed or slow script never hides content for good. */
  animation: defined-fallback 0.2s 2s forwards;
}
@keyframes defined-fallback { to { visibility: visible; opacity: 1; } }
```

Scope guards to elements that need them, or a subtree via `:has(:not(:defined))`, not all of `body`. One slow non-critical widget (e.g. a share button) should not delay whole-page paint.

## Attribute ⇄ property reflection

Keep HTML attribute and JS property in sync so markup and script can use the element. Attribute values are **always strings**. Coerce them.

```javascript
class MyToggle extends HTMLElement {
  static observedAttributes = ['label', 'count', 'disabled'];

  // String attribute reflected via getter/setter.
  get label() { return this.getAttribute('label') ?? ''; }
  set label(v) {
    v ? this.setAttribute('label', v) : this.removeAttribute('label');
  }

  // Numeric attribute: coerce from string on read, serialize on write.
  get count() { return Number(this.getAttribute('count')) || 0; }
  set count(v) { this.setAttribute('count', String(v)); }

  // Boolean attribute: present = true, absent = false. Never set it to "false".
  get disabled() { return this.hasAttribute('disabled'); }
  set disabled(on) { this.toggleAttribute('disabled', !!on); }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal !== newVal) this.render();
  }
}
```

### Where the value lives

The example uses the **DOM as source of truth**: each getter reads `getAttribute`. That suits a few simple string-ish attributes; one place holds state, so it cannot desync.

For richer components, keep the **source of truth in a JS field** and reflect *outward* to an attribute only when something else must see it (e.g. CSS targeting or a consumer read). Field reads are much cheaper than parsing/coercing attributes each access, and non-string values never round-trip serialization. Thus libraries like Lit hold state in JS and reflect selectively instead of using attributes as storage: reflect only what outsiders must observe, not every property.

Pitfalls:

- **`observedAttributes` discipline**: list only attributes whose change must re-render or trigger a side effect. Observing all adds a callback to every mutation for no benefit.
- **Reflection loops**: a setter writing an attribute re-enters `attributeChangedCallback`. Guard with an `oldVal !== newVal` check, as above.
- **Accessible state**: derive assistive-technology state (ARIA via `ElementInternals`, or attributes on the inner native control) from the visible state source of truth. Update it on every state-changing path: upgrade-time attributes, `attributeChangedCallback`, property setters, and user interaction. Otherwise state from markup or consumer script changes what is shown, not what is announced (WCAG 4.1.2 Name, Role, Value).
- **Re-rendering**: update only changing nodes instead of rebuilding the shadow tree with `innerHTML`. Replacing a focused element moves focus to `<body>`, losing keyboard and screen reader place (WCAG 2.4.3 Focus Order).
- **Style-only state**: for internal state driving only styling (loading, active, expanded), prefer **custom states** over a synthetic attribute. See [Custom states](#custom-states). Reflect to an attribute only when consumers must set state from markup.

## Custom states

Custom states are boolean flags an element exposes *about itself* for CSS targeting. Set via `ElementInternals`; match with `:state()`. Use for internal runtime UI state (`busy`, `expanded`, `invalid`) instead of a synthetic attribute: no collision with consumer attributes, never in DOM, read-only outside (consumers can *style* `:state()`, not forge it).

```javascript
class AsyncButton extends HTMLElement {
  #internals;
  #action = async () => {};

  constructor() {
    super();
    this.#internals = this.attachInternals();
  }

  set action(fn) { this.#action = fn; } // host supplies the work to run

  async run() {
    if (this.#internals.states.has('busy')) return; // guard re-entry
    this.#internals.states.add('busy');
    this.#internals.ariaBusy = 'true'; // assistive technologies don't see custom states
    this.#internals.states.delete('success');
    this.#internals.states.delete('error');
    try {
      await this.#action();
      this.#internals.states.add('success');
    } catch {
      this.#internals.states.add('error');
    } finally {
      this.#internals.states.delete('busy');
      this.#internals.ariaBusy = 'false';
    }
  }
}
```

`CustomStateSet` is a set, so independent states compose (e.g. `busy` plus `error`) without a combined `data-status` enum.

Custom states reach CSS only; assistive technologies do not see them. When a state conveys meaning (busy, success, error, invalid, expanded), also expose ARIA state via `ElementInternals` (as with `ariaBusy`) or the inner native control, show it in text, not color alone, and announce action outcomes (e.g. save success/failure) as a status message (WCAG 4.1.2 Name, Role, Value; 1.4.1 Use of Color; 4.1.3 Status Messages).

**Custom state is runtime-only.** It does not serialize to the DOM, so it does not survive reload, re-creation, or server rendering. For markup-set or persisted state, use an **attribute** (see [Where the value lives](#where-the-value-lives)) and restore it in `connectedCallback` from your source of truth. Rule: custom state for runtime-derived state needing only *styling*; attribute for markup-set or serialized state.

For styling these states inside the component or from a consumer stylesheet, see `styling-web-components` (via `npx -y modern-web-guidance@latest retrieve "styling-web-components"`).

## Naming conventions

- True-private state: native `#` fields (`#count`) for hard encapsulation; a `_` prefix only when subclasses must reach it. `#` fields are not inherited: subclasses cannot see base class private fields.
- Symbol-keyed properties are a middle ground: hidden from ordinary enumeration but reachable by code holding the symbol (export it, or expose a `static` class field). Symbols are unique, so two with the same description never collide. This helps controlled subclass or sibling access that `#` fields cannot provide.
- Do **not** shadow global attributes (`style`, `class`, `id`, `slot`, `part`, `title`, `lang`, `dir`) with own properties (e.g. a `role` or `ariaLabel` class field): this breaks built-in behavior, and setting the property no longer changes the attribute or assistive-technology data. `disabled` is global only on form controls; elsewhere implement its effect yourself (ignore activation and expose state, e.g. `this.#internals.ariaDisabled = 'true'`). If component styles set `display` on `:host`, also add `:host([hidden]) { display: none; }`, or `hidden` stops hiding the element and content stays visible, focusable, and in the accessibility tree.

When naming a new API surface, follow platform conventions: lowercase kebab-case with at least one hyphen for tag names (e.g. `my-toggle`), `lowerCamelCase` for properties and methods, and lowercase attribute names synced with properties.
