# Platform Controls Dismiss Dialog

When modal dialog is open, users expect familiar controls to dismiss it: pressing <kbd>Esc</kbd> on keyboard, back button or gesture on mobile platforms, or dismiss gesture with assistive technologies.

`<dialog>` element originally supported dismissal with <kbd>Esc</kbd>, but not other platform controls e.g. mobile back button/gesture. `closedby` attribute for `<dialog>` elements extends close-request behavior to more platform-specific controls. This applies to `<dialog>` elements opened in modal state: imperatively with `showModal()` in JavaScript, or declaratively with `show-modal` invoker command. Developers already using `<dialog>` element need no specific change.

```html
<!-- MANDATORY: must be opened with either `showModal()` with JavaScript or the `show-modal` command using declarative command invokers in order respond to close requests including platform-specific controls. -->
<dialog id="modal-default" aria-labelledby="example">
  <h1 id="example">Example</h1>
  <p>Modal that can be dismissed with close requests.</p>
  <button command="close" commandfor="modal-default">Close</button>
</dialog>
```

When a modal `<dialog>` opens, it responds to close requests without `closedby` the same as when `closedby` is explicitly `closerequest`.

```html
<!-- This is unnecessary as it is the default behavior for modal dialogs -->
<dialog closedby="closerequest" aria-labelledby="example">
  <h1 id="example">Example</h1>
  <p>Modal that can be dismissed with close requests.</p>
</dialog>
```

If you want “light dismiss” behavior, set `closedby` to `any`:

```html
<dialog id="modal-closedby-any" closedby="any" aria-labelledby="example">
  <button aria-label="Close" command="close" commandfor="modal-closedby-any">
    <!-- close icon -->
  </button>
  <h1 id="example">Example</h1>
  <p>Modal that can be dismissed with close requests and light dismiss.</p>
</dialog>
```

## Accessibility considerations

Always show visible close button. This gives people clear, alternative way to close modal dialog.

Don't include components in modal dialog use `Esc` key for interaction. They may cause dialog to close inadvertently. If modal dialog includes components use `Esc` key (e.g. menu or combobox), ensure they capture `Esc` key press when focused and use it accordingly, so dialog does not close accidentally.

## Fallback strategies

Support for <dialog closedby>: Limited availability.
Supported by: Chrome 134 (Mar 2025), Edge 134 (Mar 2025), and Firefox 141 (Jul 2025).
Unsupported in: Safari.

`<dialog>` elements opened in modal state can already be dismissed with <kbd>Esc</kbd>, so no fallback is necessary. There is no good way to implement close requests from mobile back button/gesture, so embrace this feature as progressive enhancement. There are other inclusive ways to dismiss modal dialog. Similarly, light dismiss behavior for `<dialog>` element using `closedby="any"` is progressive enhancement.
