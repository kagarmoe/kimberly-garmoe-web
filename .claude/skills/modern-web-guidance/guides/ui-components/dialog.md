# Dialog
## Overview
Use native `<dialog>` for modal/non-modal dialogs. It gives accessibility semantics, focus handling, top-layer rendering, `Esc` handling custom overlays rebuild manually.
## Choose the overlay type
Pick first matching rule; if unsure, use Rule 1.
### Rule 1: The overlay interrupts the user and blocks the page (default)
Use for confirmations, forms, sign-in, destructive actions, any "modal", "dialog", "lightbox", "popup" request unless specified otherwise. Use `<dialog>` as modal, declaratively with `command="show-modal"` (see `declarative-dialog-popover-control` (via `npx -y modern-web-guidance@latest retrieve "declarative-dialog-popover-control"`))/from script with `showModal()`.
```html
<button type="button" command="show-modal" commandfor="confirm">Delete</button>

<!-- MANDATORY: no role="dialog" or aria-modal; the native modal already provides them -->
<dialog id="confirm" aria-labelledby="confirm-title">
  <h1 id="confirm-title">Delete this item?</h1>
  <form method="dialog">
    <button value="cancel" autofocus>Cancel</button>
    <button value="delete">Delete</button>
  </form>
</dialog>
```
Browser gives: inert page, focus containment, top layer, `::backdrop`, `Esc`/back-gesture dismissal, focus return to invoker.
- DON'T add `role="dialog"`, `aria-modal`, focus trap, `inert` toggling, `Esc` handler.
- DON'T open it with `show()`/`open` attribute.
- DO stop page scrolling behind it with CSS below. See `prevent-page-scroll-under-modal-dialog` (via `npx -y modern-web-guidance@latest retrieve "prevent-page-scroll-under-modal-dialog"`) for details.
- DON'T lock scrolling with `overflow: hidden`/`position: fixed` on `html`/`body`.
```css
/* MANDATORY (both rules): without them, scrolling over the backdrop or inside the dialog scrolls the page behind it */
dialog:modal {
  overscroll-behavior: contain; /* stops scroll gestures in the dialog chaining to the page */
}
dialog::backdrop {
  overflow: hidden; /* ::backdrop is not a scroll container by default, so it would ignore overscroll-behavior */
  overscroll-behavior: contain;
}
```
Not for menus/tooltips: See Rule 3.
### Rule 2: The user keeps working in the page while the panel is open
Use for find bars, inspectors, palettes, compose panes that remain dialogs semantically. Use `<dialog popover>` for top-layer panel with popover dismissal (`auto` light-dismisses, `manual` doesn't). Use `dialog.show()` only when panel must not be in top layer.
```html
<button type="button" popovertarget="find">Find</button>
<dialog id="find" popover="manual" aria-labelledby="find-title">
  <h2 id="find-title">Find</h2>
  <input type="search" aria-label="Search">
  <button type="button" popovertarget="find" popovertargetaction="hide">Close</button>
</dialog>
```
Page stays interactive and isn't made inert.
- DO include visible close button.
- DON'T use `showModal()`, blocks page. Not for blocking confirmations: See Rule 1.
### Rule 3: The overlay is not a dialog
Use for menus, dropdowns, tooltips, hovercards, and toasts. Use semantic element with `popover` attribute, not `<dialog>`.
```html
<button type="button" popovertarget="menu">Actions</button>
<ul id="menu" popover>
  <li><a href="/rename">Rename</a></li>
</ul>
```
## Choose how it can be dismissed
Default depends on how dialog opens. If `closedby` is absent/invalid, `showModal()` behaves as `closerequest`; any other opening behaves as `none`.
- Esc and back gesture only (modal default): Set nothing, `closedby="closerequest"`.
- click outside to close: Use `closedby="any"`.
- Only developer closes it (e.g. Form with unsaved changes): Use `closedby="none"` and add confirmation path. See Closing below.
## Guidelines
### Accessible name and initial focus
- DO name every dialog with `aria-labelledby` pointing at its heading, `aria-label` when no visible title exists.
- DO put `autofocus` on primary control/first field.
- DO put `autofocus` on safe action (like Cancel/Keep) in destructive confirmation.
- DON'T write code to return focus on close. Browser returns it to invoker.
### Opening
- DO open declaratively with `command="show-modal"` and `commandfor` on `<button>`. See `declarative-dialog-popover-control` (via `npx -y modern-web-guidance@latest retrieve "declarative-dialog-popover-control"`).
- DO use `dialog.showModal()` when opening from script.
### Closing
- DO close with `<form method="dialog">` buttons/`command="close"`.
- DO choose `closedby` deliberately: `any` (light dismiss and `Esc`), `closerequest` (`Esc` only, modal default), `none` (developer-controlled close only).
- DO use `command="request-close"`/`requestClose()` for Cancel buttons must honor unsaved-changes logic. They fire `cancel` first and ignore `closedby`.
- DO treat `closedby` as progressive enhancement. `Esc` and mobile back gesture already close modals without it.
### Hooking into close
- DO read `dialog.returnValue` in `close` listener to learn which button was used; reset with `dialog.returnValue = ''`. `Esc`/other close requests set no value; browsers differ on clearing previous value, so stale value can leak without reset. Treat `''` as "dismissed without choosing".
- DO use `cancel` to intercept `Esc` and `request-close`, but don't rely on `preventDefault()` for repeated `Esc` presses without user activation.
- DO use `closedby="none"` with explicit confirmation step for dirty forms.
- DO tell user why dialog stayed open when `cancel` prevented: Show visible message and reference it with `aria-describedby` from focused control (like Discard), so screen reader reads it when focus moves. Otherwise focus moving to new button announces only its name.
- DON'T let confirmation move controls under pointer. Reserve message space (hide with `visibility`, not `display`/`hidden`) and add destructive button where existing buttons stay still (e.g. First in right-aligned row), so second click at same spot cannot discard changes.
### Non-modal dialogs
- DO use `<dialog popover>` (`auto`/`manual`) for top-layer panel, and `dialog.show()` when don't want top layer.
- DO include visible close button in every non-modal dialog.
### Backdrop and styling
- DO style `::backdrop` and use `dialog:modal` to target modal-only styles.
- DO leave animation to `animate-to-from-top-layer` (via `npx -y modern-web-guidance@latest retrieve "animate-to-from-top-layer"`), dragging to `drag` (via `npx -y modern-web-guidance@latest retrieve "drag"`), and reparenting to `persistent-top-layer-ui` (via `npx -y modern-web-guidance@latest retrieve "persistent-top-layer-ui"`).
- DON'T set `display` on `dialog` unconditionally; it overrides closed state. Scope it with `dialog[open]`.
### Accessibility
- DON'T add `role="dialog"`, `aria-modal`, manual focus trap, `inert` toggling to native modal.
- DO use native `<button>` with accessible name for close controls.
- DO use one consistent heading level for dialog titles.
- DO use level-1 heading for main heading in modal dialogs, as it's first heading in scope.
- DO Ensure non-modal dialogs are displayed where content is absent/minimal. To adhere to WCAG 2.4.11, ensure focused elements aren't completely obscured by non-modal dialog.
## Fallback strategies
### `closedby` (`dialog-closedby`)
<dialog closedby>: Limited availability. Support: Chrome 134 (Mar 2025), Edge 134 (Mar 2025), and Firefox 141 (Jul 2025). No support: Safari. Without `closedby`, modals still close with `Esc`/back gesture; only click-outside is lost (graceful degradation). `closedby="none"` is ignored: `Esc` fires `cancel` then closes dialog. Keep unsaved-changes guard in `cancel` handler, not `closedby="none"` alone, so it protects where `closedby` is missing. If Baseline target needs light dismiss, add this where `closedby` is missing:
```js
if (!('closedBy' in HTMLDialogElement.prototype)) {
  // Test the pointer position, not event.target: the <dialog> is also the target for its own
  // padding and the gaps between its children, so a target check would close on those clicks
  const outside = (e, dialog) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e, dialog); });
    // Require the press and the release outside, so a text-selection drag that ends on the backdrop does not dismiss
    dialog.addEventListener('pointerup', (e) => { if (pressedOutside && outside(e, dialog)) dialog.close(); });
  }
}
```
### `overscroll-behavior`
Overscroll-behavior: Limited availability. Support: Chrome 144 (Jan 2026), Edge 144 (Jan 2026), and Firefox 150 (Apr 2026). No support: Safari. Treat scroll containment as progressive enhancement. Do not feature-detect it: `@supports` reports property supported even where non-scrollable containers ignore it. Where unenforced, dialog still contains scroll when own content overflows, and `showModal()` still makes page inert. Do not fall back to `overflow: hidden`/`position: fixed` on `html`/`body`: Removes root scrollbar and shifts layout.
### Invoker Commands (`command` / `commandfor`)
Invoker commands: Newly available since 2025-12-12. Support: Chrome 135 (Apr 2025), Edge 135 (Apr 2025), Firefox 144 (Oct 2025), and Safari 26.2 (Dec 2025). If Baseline target lacks Invoker Commands, keep same markup and conditionally load polyfill (same experience as progressive enhancement). Detect on interface; never load unconditionally:
```js
// MANDATORY: feature detect on HTMLButtonElement.prototype and load only when native support is missing
if (!('commandForElement' in HTMLButtonElement.prototype)) {
  import('invokers-polyfill'); // npm install invokers-polyfill
}
```
Only Rules 2 and 3 use Popover.
### Fallbacks & browser support for Popover
Popover: Newly available since 2025-01-27. Support: Chrome 116 (Aug 2023), Edge 116 (Aug 2023), Firefox 125 (Apr 2024), Safari 17 (Sep 2023), and Safari iOS 18.3 (Jan 2025). Popover API is mostly progressive enhancement, but top-layer promotion, light-dismiss, `popovertarget` invocation have no CSS-only equivalent. Older browsers need polyfill/manual fallback. Polyfill: For `popover` attribute in older browsers, conditionally load [`@oddbird/popover-polyfill`](https://github.com/oddbird/popover-polyfill). MANDATORY: Feature detect `popover` property on `HTMLElement.prototype`, and load polyfill only when native support missing—not unconditionally. With bundler/import map:
```js
// MANDATORY: Feature detect 'popover' on HTMLElement.prototype.
if (!Object.hasOwn(HTMLElement.prototype, "popover")) {
  import("@oddbird/popover-polyfill");
}
```
If not with package manager, import from CDN, e.g. `"https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js"`. Polyfill caveats:
- Do NOT use `popover` IDL attribute in code that may run before polyfill fully loads. It won't mirror as attribute, popover won't be detected by polyfill, and property shadows polyfill accessor forever. Use `setAttribute()`/`removeAttribute()` instead.
- Styling caveat: Polyfill cannot define real `:popover-open` pseudo-class, so applies `.\:popover-open` class instead. MANDATORY: Combine both with `:is()`/`:where()`, otherwise browsers lacking `:popover-open` discard entire rule:
```css
[popover]:is(:popover-open, .\:popover-open) {
  display: block;
}
```
Polyfill patches `querySelector`, `querySelectorAll`, `matches`, and `closest` on documents/elements to match `.\:popover-open` when `:popover-open` queried, so no must list both.
```js
// Good:
const isOpen = element.matches(':popover-open');
// Bad:
const isOpen = element.matches(':popover-open, .\:popover-open');
```
To prevent popovers from showing before polyfill loads, hide them with CSS:
```css
@supports not selector(:popover-open) {
  [popover]:not(.\:popover-open) {
    display: none;
  }
}
```
