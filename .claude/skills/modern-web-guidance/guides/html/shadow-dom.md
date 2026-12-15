# Shadow DOM, Templates & Slots

A shadow root is an encapsulated DOM subtree on a host element: inside styles do not leak out, page styles do not leak in (except inherited properties). Templates construct the tree; slots project Light DOM content into it.

## Attaching a shadow root

```javascript
this.attachShadow({ mode: 'open', delegatesFocus: true });
```

`delegatesFocus: true` moves host focus to the first focusable shadow element, routes `:focus` styling to the host, and on form-associated custom elements (`static formAssociated = true`) forwards `<label>` clicks to the inner control. Set it when the component wraps focusable controls, but not when the host itself is focusable with role and state (focus would skip host). Use `mode: 'open'` almost always so dev tools, page scripts, and server hydration can reach `element.shadowRoot` (see `web-components` (via `npx -y modern-web-guidance@latest retrieve "web-components"`)).

## Templates: construct the tree efficiently

Define `<template>` **once** (module scope or static field) and clone per instance; cloning a parsed fragment is far faster than re-parsing an `innerHTML` string.

```javascript
const template = document.createElement('template');
template.innerHTML = `
  <div class="card">
    <slot name="header"></slot>
    <div class="body"><slot></slot></div>
    <slot name="footer"></slot>
  </div>
`;

class MyCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    // MANDATORY: deep-clone the template content so each instance gets its own nodes.
    this.shadowRoot.append(template.content.cloneNode(true));
  }
}
customElements.define('my-card', MyCard);
```

Keep templates lean. Deep "div soup" and nested shadow roots add style-resolution and layout cost at scale. Prefer a flat structure and semantic elements.

## Slots: the parts that surprise people

Default and named slots work as documented; these behaviors surprise:

- **Whitespace counts.** Text nodes between elements (including whitespace) go to the default slot, which is rarely truly "empty."
- **DOM order is preserved, not slot order.** Projected nodes keep original Light DOM order for `:first-child`/`:last-child`, regardless of slot. `::slotted(*:first-child)` targets the first *DOM* child, not the first child of that slot.
- **`slotchange` is the upgrade-timing signal.** It fires when assigned nodes change (including initial assignment) and reliably signals Light DOM children arrived after upgrade, when they may not exist in `connectedCallback`.

```javascript
this.shadowRoot.querySelector('slot[name="header"]')
  .addEventListener('slotchange', (e) => {
    const nodes = e.target.assignedElements();
    this.toggleAttribute('has-header', nodes.length > 0);
  });
```

## Loading stylesheets into a shadow root

| Method | Pros | Cons |
| :--- | :--- | :--- |
| `<style>` in the template | Simple, fully encapsulated, works without JS. | Duplicated per instance; bloats the DOM at scale. |
| `<link rel="stylesheet">` | Cacheable external file. | Extra request; risks a flash of unstyled content. |
| `adoptedStyleSheets` | One shared `CSSStyleSheet` across all instances; fastest at scale. | Requires JS; constructed sheets don't support `@import`. |

For many instances, prefer a shared constructed stylesheet:

```javascript
const sheet = new CSSStyleSheet();
sheet.replaceSync(`:host { display: block; }`);

class MyCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    // The same sheet object is reused by every instance; no per-instance parse.
    this.shadowRoot.adoptedStyleSheets = [sheet];
  }
}
```
