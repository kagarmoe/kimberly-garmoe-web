# Move DOM Element Without Losing State

Reparenting with methods such as `appendChild()` or `insertBefore()` removes and reinserts the element, resetting many internal states: it reloads `<iframe>` elements, restarts CSS animations, and makes inputs lose focus.

To move an element and keep its state, use `moveBefore()`. It performs an atomic move and bypasses removal and insertion.

## Moving an element with state

Use `moveBefore()` as you use `insertBefore()`. It takes two arguments: the node to move, and a reference node to insert before (or `null` to append to the end of the new parent).

```javascript
const newParent = document.getElementById('new-parent');
const elementWithState = document.getElementById('iframe-or-focused-input');

// MANDATORY: Use moveBefore to preserve state. 
// Passing null as the second argument appends the element to the end of newParent.
newParent.moveBefore(elementWithState, null);
```

## Moving custom elements (Web Components)

When moving custom elements with `moveBefore()`, their `connectedCallback` and `disconnectedCallback` lifecycle methods do not fire.

If the custom element must run logic when moved, implement `connectedMoveCallback()` in the custom element definition.

```javascript
class MyCustomElement extends HTMLElement {
  connectedCallback() {
    // Runs on initial insertion.
  }
  
  connectedMoveCallback() {
    // Runs when the element is moved via moveBefore().
    // Use this to update state that depends on the new DOM location.
  }
}
```

## Fallback strategies

moveBefore(): Limited availability. Chrome 133 (Feb 2025), Edge 133 (Feb 2025), Firefox 144 (Oct 2025). Unsupported: Safari.

`moveBefore()` is a progressive enhancement. Use feature detection before calling it. Fall back to `insertBefore()` or `appendChild()` in older browsers.

```javascript
const targetParent = document.getElementById('target-container');
const nodeToMove = document.getElementById('moving-element');

// Check if moveBefore is supported on the Element prototype
if ('moveBefore' in Element.prototype) {
  targetParent.moveBefore(nodeToMove, null);
} else {
  // Fallback: traditional move. 
  // Note: This WILL reset <iframe>, animation, and focus state in unsupported browsers.
  targetParent.insertBefore(nodeToMove, null);
}
```

## Accessibility considerations

Do not let moving or reparenting cause disorienting context changes, such as loss of keyboard focus to `<body>`.

Where possible, let the user trigger the change. Automatic changes can cause unexpected context changes.

Do not let moving or reparenting change the meaning of the content. For example, if a page has several content panels users can read independently and in any order, repositioning does not change meaning. If panels must follow a sequence to be understood, repositioning them in the DOM can break the reading sequence even when visual order makes sense. 

If moving or reparenting triggers an important change, such as moving a video to a "Favorites" list in another page area, use a live region to confirm the move succeeded.