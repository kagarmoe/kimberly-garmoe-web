# Styling Web Components

Shadow DOM is a style boundary: page rules do not reach in and component rules do not leak out. Only **inherited** properties (including custom properties) cross it.

## `:host`, `:host()`, `:host-context()`

```css
/* The component's own host element, styled from inside its shadow tree. */
:host { display: block; }

/* Only when the host matches a selector (e.g. a reflected state attribute). */
:host([disabled]) { opacity: 0.5; pointer-events: none; }

/* Based on an ancestor in the Light DOM; useful for theming. */
:host-context([theme="dark"]) { background: #111; color: #eee; }
```

**Avoid `:host-context()`**: it tests ancestors outside the boundary, is not shipped by Firefox or Safari, and CSSWG leans against further development. Treat it as Chromium-only. Theme with an inherited CSS custom property instead (below): the consumer sets it on an ancestor and the component reads it across the boundary. This works everywhere and keeps both sides decoupled.

## Inherited properties and custom properties cross the boundary

Inherited CSS properties (`color`, `font-family`, `line-height`, custom properties) **do** cross the boundary. Custom properties are the primary theming API; expose them with sensible fallbacks.

```css
:host {
  /* Consumers override --card-bg from outside; the fallback keeps it usable. */
  background: var(--card-bg, white);
  color: var(--card-fg, black);
}
```

A custom property *defined* on `:host` can only be overridden by host-targeting rules. Leave public properties unset on `:host` and rely on each `var()` fallback so they inherit and can be overridden anywhere up the tree; do not seed them on `:host`.

To declare the fallback once instead of at every `var()`, define private "shadow" properties on `:host` that read public ones and use them internally:

```css
:host {
  --_card-bg: var(--card-bg, white);
  --_card-fg: var(--card-fg, black);
}
.card { background: var(--_card-bg); color: var(--_card-fg); }
```

Consumers override `--card-bg` from outside; the underscore marks the alias internal.

## `::slotted()`: styling projected Light DOM

`::slotted(selector)` targets **top-level** slotted nodes. It cannot reach descendants and loses to Light DOM rules (the consumer owns its content). Use it for light touch-ups, not control. `::slotted(...) !important` can beat consumer rules but overrides consumer-owned styling; use it only for structural fixes.

```css
/* Matches a slotted <p>, but NOT a <p> nested inside a slotted <div>. */
::slotted(p) { margin: 0; }
```

## `::part()` and `exportparts`: expose internals for theming

Mark an internal element with `part="name"` so consumers can style it with any property without learning your structure.

```html
<!-- inside the shadow template -->
<button part="submit">Submit</button>
```

```css
/* consumer stylesheet */
my-card::part(submit) { background: navy; color: white; }
```

Expose a few **high-level** parts (button, input, label), not every `<div>`; broad surfaces make brittle APIs. Forward a nested component's parts with `exportparts`:

```html
<inner-widget exportparts="submit: card-submit"></inner-widget>
```

Choose deliberately: **custom properties** for constrained, design-system-safe values; **parts** for unrestricted styling of one element.

## Forwarding styles to a wrapped native element

Wrapping a native control (`<my-button>` around a real `<button>`) has three pitfalls:

- **Form controls don't inherit typography.** `color` and custom properties cross the boundary, but `<button>`, `<input>`, and `<select>` take `font` and related properties from the UA stylesheet, which does not inherit. Set `font: inherit` (and usually `color: inherit`) inside the shadow tree, or the control uses the platform font.
- **`:host` styles don't reach the inner element.** `background`/`border`/`padding` on `:host` style the host box, not the control. Use `::part` for open-ended styling or custom properties for a fixed set; `:host` rules do not cascade into the wrapped element.
- **`display: contents` + `all: inherit` is a tradeoff, not a shortcut.** `display: contents` on the host plus `all: inherit` on the control is the only generic way to pass arbitrary styles to a wrapped native element without per-component parts or custom properties. Removing the host box is usually the point. Caveats: `all: inherit` wipes UA defaults (scope to specific properties or use `revert` to restore defaults); `getBoundingClientRect()` and `getClientRects()` return zero for `display: contents` elements, breaking anchor positioning against the host. Use `::part` or custom properties when this does not fit.

## `:state()`: style the component's own states

A custom element exposes boolean states through `ElementInternals` via `this.#internals.states.add('busy')` and `.delete('busy')` (see `custom-elements` (via `npx -y modern-web-guidance@latest retrieve "custom-elements"`) for lifecycle usage). States become a styling channel across the boundary for *state*, like `::part` and custom properties. Match them in the shadow tree with `:host(:state(name))` and in a consumer stylesheet with `tag-name:state(name)`:

```css
/* Inside the component's shadow tree. */
:host(:state(busy)) button { opacity: 0.6; pointer-events: none; }

/* From the consumer's stylesheet — a read-only public hook. */
favorite-button:state(favorited) { filter: drop-shadow(0 0 4px crimson); }
```

Unlike a reflected attribute, a custom state is **read-only to the outside**: consumers can style but not set or forge it. Prefer it over `data-*` when the component owns the state and only styling is needed.

## `@layer` and container queries inside components

- **Cascade layers** (`@layer`) work inside a shadow root and are scoped to it; layer names are independent of page layers. Use them to order component styles (e.g. `@layer base, theme;`) so consumer overrides via custom properties and `::part` win predictably.
- **Container queries** respond to the space given, not the viewport. Declare the host or wrapper as a container (give `:host` a layout box such as `display: block`, since custom elements default to `display: inline` and size containment ignores `inline` and `contents` elements) and query it so the component adapts to its container.

```css
:host {
  display: block; /* Required: size containment does not apply to default display: inline */
  container-type: inline-size;
}

@container (min-width: 30rem) {
  .card { grid-template-columns: 1fr 2fr; }
}
```

## Fallback strategies

Baseline status for Shadow parts: Widely available. It's been Baseline since 2020-07-28.
Supported by: Chrome 73 (Mar 2019), Edge 79 (Jan 2020), Firefox 72 (Jan 2020), Safari 13.1 (Mar 2020), and Safari iOS 13.4 (Mar 2020).

Baseline status for Cascade layers: Widely available. It's been Baseline since 2022-03-14.
Supported by: Chrome 99 (Mar 2022), Edge 99 (Mar 2022), Firefox 97 (Feb 2022), and Safari 15.4 (Mar 2022).

Baseline status for Container queries (size): Widely available. It's been Baseline since 2023-02-14.
Supported by: Chrome 105 (Sep 2022), Edge 105 (Sep 2022), Firefox 110 (Feb 2023), and Safari 16 (Sep 2022).

Browser support for :host-context(): Limited availability.
Supported by: Chrome 54 (Oct 2016) and Edge 79 (Jan 2020).
Unsupported in: Firefox and Safari.

`::part`, cascade layers, and container queries are broadly available. Theme through inherited custom properties, which work everywhere. Do **not** rely on `:host-context()`: it is effectively Chromium-only.
