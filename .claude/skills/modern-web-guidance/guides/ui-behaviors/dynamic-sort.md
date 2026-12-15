# Handling dynamic user-triggered changes to sort order

Use when a user action reorders a list, card grid, or table with no item mid-interaction. Covers only applying the new DOM order (moving nodes, animating, announcing, performance), not computing order or triggers.

## Reorder the existing nodes

**MANDATORY:** Reorder existing DOM nodes; do not recreate them. `innerHTML` or re-rendering discards focus, item scroll position, and image state, and breaks view transitions, which match elements by identity.

Use `moveBefore()` not `append()` so moved items keep state such as `<iframe>` content, playing animations, and focus.

```javascript
// `orderedNodes` is the container's existing child elements in their new order.
function reorder(container, orderedNodes) {
  // Moving each node to the end in order is enough; no need to compute minimal moves.
  for (const node of orderedNodes) container.moveBefore(node, null);
}
```

**DO NOT** fake order with CSS `order` or `flex-direction: row-reverse`. Visual and DOM order must match so keyboard and screen reader order follows what the user sees.

### Reordering table rows

For a `<table>`, move `<tr>` elements within `<tbody>` with the same function: `reorder(tbody, orderedRows)`. Never reorder `<thead>` rows or recreate `<tbody>`.

## Optionally animate the reorder with view transitions

Animation is an enhancement; reordering works without it. To animate, wrap the reorder in a view transition and give every item a unique `view-transition-name` so each animates from old to new position. Without names, the list snaps.

Use `view-transition-name: match-element` instead of generating a name per item.

MANDATORY: Always respect reduced-motion preferences with the `prefers-reduced-motion` media query.

Baseline status for View transitions: Newly available. It's been Baseline since 2025-10-14.
Supported by: Chrome 111 (Mar 2023), Edge 111 (Mar 2023), Firefox 144 (Oct 2025), and Safari 18 (Sep 2024).

```css
.item {
  /* Derives a unique name from each element's identity. */
  view-transition-name: match-element;
}

@media (prefers-reduced-motion: reduce) {
  ::view-transition-group(*),
  ::view-transition-old(*),
  ::view-transition-new(*) {
    animation: none;
  }
}
```

```javascript
function reorderWithTransition(list, orderedNodes) {
  const update = () => reorder(list, orderedNodes);

  // Prefer a transition scoped to the list: the rest of the page stays interactive.
  // Fall back to a document-level transition, then to a plain update.
  if (list.startViewTransition) {
    list.startViewTransition(update);
  } else if (document.startViewTransition) {
    document.startViewTransition(update);
  } else {
    update();
  }
}
```

* **Rapid changes:** A new view transition skips the one in flight, desired when flipping through options quickly. Apply the final state in the update callback so the DOM ends correctly even if animation is skipped.
* **Large lists:** Every named element is captured as an image, so naming hundreds of items is expensive; `match-element` names every matching element too. Skip the transition above a few hundred items.
* **Interactivity:** A document-level view transition blocks pointer events page-wide; `list.startViewTransition()` affects only the list subtree. Prefer the scoped form and keep animation brief. Names need uniqueness only within scope. For table rows, scope the `<table>` or a wrapper. See `scoped-component-transitions` (via `npx -y modern-web-guidance@latest retrieve "scoped-component-transitions"`).

## Announce the change once

Reordering moves many nodes, but the user performed one action. **DO NOT** put `aria-live` on the list, which announces every moved item. Instead:

* Add one visually hidden `role="status"` element and set its text once per reorder, after starting the update. It must be in the DOM before its text changes.
* Name the result, not the mechanism: "Sorted by price, low to high, 24 items".
* Keep focus on the control that triggered the change. Do not move focus into the list.
* Make the current order readable from the control itself so screen reader users landing on it hear the selection without searching. Native controls (`<select>`, radios) already do; for toggle buttons, use `aria-pressed` and label current state, not action.

```html
<p id="reorder-status" role="status" class="visually-hidden"></p>
```

```css
/* Hides the status text visually but keeps it available to screen readers. Do not use display: none. */
.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
```

```javascript
reorderWithTransition(list, orderedNodes);
// Set the message once, not once per item.
status.textContent = `Sorted by price, low to high, ${orderedNodes.length} items`;
```

## Performance on large lists

* Layout and rendering are the cost, not order computation. Reorder nodes in one pass with no layout reads (`offsetTop`, `getBoundingClientRect()`) in the loop.
* Add `content-visibility: auto` with `contain-intrinsic-size` to long-list items so off-screen items skip rendering.
* Above roughly a thousand items, virtualize the list instead of keeping every node in the DOM; skip the view transition when virtualizing.
* For expensive reorders (very large lists, or an order set through several inputs), apply the new order only when the user confirms it, for example with an Apply button. Do not apply it on every input change.

## Fallbacks

Browser support for Element-scoped view transitions: Limited availability.
Supported by: Chrome 147 (Apr 2026) and Edge 147 (Apr 2026).
Unsupported in: Firefox and Safari.

If your Baseline target lacks `element.startViewTransition()`, use `document.startViewTransition()`; if that is also missing, reorder without animation. The list still sorts correctly and announcements are unchanged—graceful degradation, since animation is not core.

Browser support for moveBefore(): Limited availability.
Supported by: Chrome 133 (Feb 2025), Edge 133 (Feb 2025), and Firefox 144 (Oct 2025).
Unsupported in: Safari.

If your Baseline target lacks `moveBefore()`, use `append()`. DOM order is identical. Items may lose focus, iframe, or animation state inside them, which matters only when items contain such state.

```javascript
function reorder(container, orderedNodes) {
  const move = Object.hasOwn(Element.prototype, 'moveBefore')
    ? (node) => container.moveBefore(node, null)
    : (node) => container.append(node);

  for (const node of orderedNodes) move(node);
}
```
