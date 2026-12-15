# Persistent Top Layer UI

Moving an open `<dialog>`, `popover`, or fullscreen element in the DOM via `appendChild()` or `insertBefore()` makes the browser implicitly remove and re-insert it. This resets state, closing open modals, popovers, and fullscreen elements abruptly.

To reparent top-layer elements without interrupting users or closing them, use the atomic `moveBefore()` API.

### Reparenting open top-layer elements

`moveBefore()` takes two arguments: the node to move and a reference node to insert before (or `null` to append to the new parent's end).

```javascript
const newParent = document.getElementById('new-container');
const dialogElement = document.getElementById('my-dialog');

// MANDATORY: Use moveBefore to ensure the <dialog> or popover stays open.
// Passing null appends it to the end of newParent.
newParent.moveBefore(dialogElement, null);
```

### Fallback strategies

moveBefore(): Limited availability.
Supported: Chrome 133 (Feb 2025), Edge 133 (Feb 2025), and Firefox 144 (Oct 2025).
Unsupported: Safari.

`moveBefore()` is a progressive enhancement; MUST feature-detect before calling it. For older browsers, fall back to traditional reparenting.

**MANDATORY**: For `<dialog>` in unsupported browsers, traditional move closes it. If it must stay open, manually re-open it after moving.

```javascript
const targetParent = document.getElementById('target-container');
const popoverOrDialog = document.getElementById('my-top-layer-element');

// Check if moveBefore is supported
if ('moveBefore' in Element.prototype) {
  targetParent.moveBefore(popoverOrDialog, null);
} else {
  // Fallback: traditional move.
  // Note: This WILL close <dialog>, popover, and fullscreen elements.
  const wasOpen = popoverOrDialog.hasAttribute('open') || popoverOrDialog.matches(':popover-open');
  targetParent.insertBefore(popoverOrDialog, null);
  
  // Manually restore state if possible
  if (wasOpen && typeof popoverOrDialog.showModal === 'function') {
    popoverOrDialog.showModal();
  } else if (wasOpen && typeof popoverOrDialog.showPopover === 'function') {
    popoverOrDialog.showPopover();
  }
}
```
