# Declarative Dialog and Popover Control

Use Invoker Commands API to toggle `<dialog>` and `[popover]` visibility from HTML buttons. This removes need for custom JavaScript event listeners.

Add `commandfor` (target ID) and `command` (action) to `<button>`. Browser then handles open/close state, focus management, and accessibility bindings (e.g. `aria-expanded`). This declarative approach removes brittle boilerplate, works as soon as HTML parses, and gives robust, natively accessible user experience.

## Implementing Declarative Popovers

Single button can toggle popover open and closed.

```html
<!-- MANDATORY: The commandfor attribute links the invoker to the ID of the target element so the browser knows what to control. -->
<!-- MANDATORY: The command attribute specifies the action to perform. Use 'toggle-popover' to handle both open and close states automatically. -->
<button commandfor="my-popover" command="toggle-popover">
  Toggle Popover
</button>

<!-- MANDATORY: The target element must have the popover attribute to be controlled as a popover. -->
<div id="my-popover" popover>
  <p>Popover content goes here.</p>
</div>
```

To control opening and closing with separate buttons, use `show-popover` and `hide-popover` commands.

**IMPORTANT:** Do NOT combine `popovertarget` and `commandfor` on same `<button>` for same popover. This double-toggles it and breaks functionality.

```html
<!-- MANDATORY: Use 'show-popover' to explicitly open the popover. It will not close the popover if clicked again. -->
<button commandfor="my-explicit-popover" command="show-popover">
  Show Popover
</button>

<div id="my-explicit-popover" popover="manual">
  <p>This popover is explicitly opened and closed by separate buttons.</p>

  <!-- MANDATORY: Use 'hide-popover' to explicitly close the targeted popover. -->
  <button commandfor="my-explicit-popover" command="hide-popover">
    Hide Popover
  </button>
</div>
```

If button inside popover hides it, focus is lost because button becomes hidden and can't retain focus. In this case, add scripting to return focus to trigger/show control, so people can continue navigating from their previous position.

## Implementing Declarative Modal Dialogs

Modal dialogs typically use separate open and close buttons, unlike popovers. Use `show-modal` command only to open dialog as modal.

```html
<!-- MANDATORY: Use command="show-modal" to trigger the dialog as a modal, trapping focus and preventing interaction with the rest of the page. -->
<!-- MANDATORY: The commandfor attribute connects this button to the dialog ID. -->
<button commandfor="confirm-dialog" command="show-modal">
  Open Confirmation
</button>

<dialog id="confirm-dialog">
  <p>Are you sure you want to proceed?</p>

  <!-- MANDATORY: Use command="close" to dismiss the dialog safely. -->
  <!-- type="button" keeps this working if the dialog content is later wrapped in a <form>. -->
  <button type="button" commandfor="confirm-dialog" command="close">
    Cancel
  </button>
</dialog>
```

MANDATORY: Any button with `commandfor` and `command` inside `<form>` (including common `<form method="dialog">` wrapper) MUST set explicit `type`: `type="button"` to run command. Don't put `command="close"` button inside `<form method="dialog">`; pick one strategy. `type="submit"` button submits form and does not run command. Command button with no `type` inside `<form>` or with `form` attribute does nothing, so older browsers without command support don't submit form by accident.

## Fallback strategies

Baseline for Invoker commands: Newly available since 2025-12-12.
Supported by: Chrome 135 (Apr 2025), Edge 135 (Apr 2025), Firefox 144 (Oct 2025), and Safari 26.2 (Dec 2025).

Invoker Commands and Popovers are not yet universally supported, so MUST use polyfills as fallbacks for older browsers.

### Polyfilling Invoker Commands

MANDATORY: Feature-detect by checking for the `commandForElement` property on the `HTMLButtonElement` prototype. Do NOT check window or document. Dynamically import polyfill only when native feature is missing. DO NOT load polyfill unconditionally.
Mandatory: Listen for 'command' event directly on target element, because native 'command' event does not bubble.

**Option 1: Using bundler**
Install via npm (`npm install invokers-polyfill`). Use this option for projects with bundler (like Vite or Webpack) or import maps. For other setups, use CDN option.

```javascript
// MANDATORY: Feature detect 'commandForElement' on HTMLButtonElement.prototype.
// Conditionally load the invokers-polyfill only in browsers lacking native support.
if (!('commandForElement' in HTMLButtonElement.prototype)) {
  import('invokers-polyfill');
}
```

**Option 2: Using CDN**
For projects without bundler, dynamically import polyfill from CDN inside `<script type="module">`.

```html
<script type="module">
  // MANDATORY: Feature detect 'commandForElement' on HTMLButtonElement.prototype.
  // Conditionally load the invokers-polyfill from a CDN only in browsers lacking native support.
  if (!('commandForElement' in HTMLButtonElement.prototype)) {
    import('https://esm.run/invokers-polyfill');
  }
</script>
```

**Invokers Polyfill Limitations**
MANDATORY: This polyfill does not handle ARIA states (e.g. `aria-expanded`) of command button as native browsers do. Handle these states yourself to keep your site fully accessible.

```javascript
// 2. Manually manage ARIA states in your listener
document.getElementById('action-target').addEventListener('command', (event) => {
  const command = event.command;
  const target = event.target;
  const source = event.source; // The button that triggered the command

  if (command === '--spin') {
    const isSpun = target.classList.toggle('is-spun');
    
    // Polyfill tip: Manually update ARIA to match the new state
    source?.setAttribute('aria-pressed', isSpun);
  }
});
```

### Fallbacks & browser support for Popover

Baseline for Popover: Newly available since 2025-01-27.
Supported by: Chrome 116 (Aug 2023), Edge 116 (Aug 2023), Firefox 125 (Apr 2024), Safari 17 (Sep 2023), and Safari iOS 18.3 (Jan 2025).

Popover API is mostly **progressive enhancement**, but its defining behaviors (top-layer promotion, light-dismiss, and `popovertarget` invocation) have no CSS-only equivalent. Older browsers need polyfill or manual fallback.

**Polyfill:** To support `popover` attribute in older browsers, conditionally load [`@oddbird/popover-polyfill`](https://github.com/oddbird/popover-polyfill). **MANDATORY:** Feature-detect by checking for `popover` property on `HTMLElement.prototype`. Load polyfill **only** when native support is missing; do NOT load it unconditionally.

With bundler or import map:

```js
// MANDATORY: Feature detect 'popover' on HTMLElement.prototype.
if (!Object.hasOwn(HTMLElement.prototype, "popover")) {
  import("@oddbird/popover-polyfill");
}
```

Without package manager, import from CDN, e.g. `"https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js"`.

Polyfill caveats:
- Do NOT use `popover` IDL attribute in code may run before polyfill fully loads. It will not mirror as attribute, popover will not be picked up by polyfill, and property will shadow polyfill accessor forever. Use `setAttribute()`/`removeAttribute()` instead.
- **Styling caveat:** Polyfill can't define real `:popover-open` pseudo-class, so it applies `.\:popover-open` class instead. **MANDATORY:** Combine two with `:is()` or `:where()`, otherwise browsers lacking `:popover-open` discard entire rule:

```css
[popover]:is(:popover-open, .\:popover-open) {
  display: block;
}
```

Polyfill patches `querySelector`, `querySelectorAll`, `matches`, and `closest` on documents and elements to match `.\:popover-open` when `:popover-open` is queried, so you need not list both.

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
