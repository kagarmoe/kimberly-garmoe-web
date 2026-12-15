# Light-Dismiss a Dialog

Modern modal dialogs often support "light-dismiss": users close dialog by clicking or tapping backdrop (area outside dialog). `closedby` enables this declaratively without custom JavaScript.

## Implementation

To enable light-dismiss:

1. Add `closedby="any"` to `<dialog>`.
2. Open dialog with `dialog.showModal()`.

### Attribute Values

- `any`: Enables light-dismiss (backdrop click), "close requests" (`Esc`), and developer mechanisms (e.g., `dialog.close()`).
- `closerequest`: Enables only "close requests" and developer mechanisms. Default for modal dialogs.
- `none`: Only developer mechanisms can close dialog.

### Styling the Backdrop
With `showModal()`, browser generates `::backdrop` pseudo-element covering viewport directly behind dialog.

```css
/* Style the backdrop to indicate the dialog is modal */
dialog::backdrop {
  background-color: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(2px); /* Optional: add blur for modern browsers */
}
```

## Example

```html
<!-- MANDATORY: Use closedby="any" to enable light-dismiss behavior -->
<dialog id="myDialog" closedby="any" aria-labelledby="dialogTitle">
  <form method="dialog">
    <h2 id="dialogTitle">Feedback</h2>
    <p>Click outside this box or press Esc to dismiss.</p>
    <button type="submit">Close</button>
  </form>
</dialog>

<button onclick="document.getElementById('myDialog').showModal()">Open Dialog</button>
```

## Constraints & Accessibility

- MANDATORY: Use `closedby="any"` for declarative light-dismiss.
- MANDATORY: Always open modal dialogs with `showModal()`: it puts dialog in top layer, traps focus, and handles `Esc`.
- DO: Always keep visible close button as clear alternative way to close.
- DO: Use `aria-labelledby` or `aria-label` for accessible dialog name.
- DO NOT: Use `closedby` for non-modal dialogs (`show()`); they have no backdrop and will not light-dismiss.
- DO NOT: Use `click` for critical logic that must run *before* closing; listen for `close` or `cancel`.

Ensure no dialog components use `Esc` for interaction, or dialog may close accidentally. If one does (e.g. menu or combobox), it must capture `Esc` when focused, use it as needed, and not close dialog.

## Fallback strategies

Browser support for <dialog closedby>: Limited availability.
Supported by: Chrome 134 (Mar 2025), Edge 134 (Mar 2025), and Firefox 141 (Jul 2025).
Unsupported in: Safari.

MANDATORY: For browsers without `closedby`, you must implement light-dismiss fallback checking whether click occurred outside dialog content boundaries using this script:

```javascript
const dialog = document.querySelector('dialog');

// Fallback for browsers without closedby support
if (!('closedBy' in HTMLDialogElement.prototype)) {
  dialog.addEventListener('click', (event) => {
    // 1. When clicking the backdrop, the event target is the dialog element itself.
    // Ignore clicks where the target is a child element inside the dialog.
    if (event.target !== dialog) return;

    // 2. Check if the click coordinates fall within the dialog's content box.
    // This distinguishes between a click on the backdrop vs a click on the dialog's background/padding.
    const rect = dialog.getBoundingClientRect();
    const isDialogContent = (
      rect.top <= event.clientY &&
      event.clientY <= rect.top + rect.height &&
      rect.left <= event.clientX &&
      event.clientX <= rect.left + rect.width
    );

    if (isDialogContent) return;

    // 3. Since the click was outside the content area (on the backdrop), manually close the dialog.
    dialog.close();
  });
}
```
