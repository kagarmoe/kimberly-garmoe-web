# Set a scroll target for the initial render

`scroll-initial-target` gives a declarative, CSS-only way to bring a descendant into the visible area of its scroll container when the container renders. Previously, developers used JavaScript (`Element.scrollIntoView()`) or URL fragments (`#item-id`), both limited and tricky.

## How to Implement

To implement this successfully:

1. Ensure a scroll container: The target element must be inside a scroll container (an element with overflow that allows scrolling, such as `overflow: auto`). This can be any ancestor, including the root `<html>` element.
2. Target the Item: Apply `scroll-initial-target: nearest` to the descendant you want to bring into view.

## Example Code: Vertical Media Feed

Here, a feed starts scrolled to a specific "featured" item instead of the top of the list.

```css
/** 
 * TARGET: The item that should be visible on initial load.
 */
.item.target {
  scroll-initial-target: nearest;
}
```

## Strategic Implementation & Best Practices

- DO use `scroll-initial-target` for "middle-start" experiences, such as a calendar starting on today or a gallery starting on a specific image.
- DO NOT confuse this with accessibility focus. It moves only the visual viewport, not keyboard focus. Manage `element.focus()` manually if the target is the starting point for keyboard users.
- DO NOT use this for a smooth "scrolling" animation on load. It is discrete and sets the position instantly during layout.
- DO NOT set `scroll-initial-target` on multiple elements in one scrollable container. If several specify `scroll-initial-target: nearest`, the browser selects the first in DOM tree order.
- DO provide dimensions for media. Scroll position is calculated during initial layout. Give images and videos an `aspect-ratio` or fixed `height`/`width` so the target does not shift after media loads.
- DO account for the Precedence Hierarchy: A URL fragment (e.g. `example.com/#top`) and the container-level `scroll-start` property take precedence over `scroll-initial-target`.

## Accessibility considerations

Because `scroll-initial-target` updates only the visual scroll offset, give keyboard and screen reader users a direct way to move focus to the prioritized content. Do not call `focus()` automatically on initial page load when preceding content (such as a header or navigation) exists; this bypasses earlier landmarks.

Choose the focus pattern that matches component semantics:

* Composite widgets (such as a date picker strip starting on today, a thumbnail `toolbar`, or a selectable `listbox` or `tablist`): apply `focusgroup` with the matching behavior token (e.g. `focusgroup="listbox"` or `focusgroup="toolbar"`, adding `nomemory` and moving `focusgroupstart` if the active item can change externally) and set `focusgroupstart` on the `scroll-initial-target` control. Tabbing in then lands on the prioritized item without a skip link; arrow keys move between items.
* Content feeds and message streams (such as a live chat thread or media feed, in a larger page or as the primary view): do not apply `focusgroup` or a roving `tabindex` to static prose items without a composite widget role. Instead, make the prioritized item programmatically focusable with `tabindex="-1"` (or target its heading or first control) and provide a skip link before the feed or a jump control beside navigation UI to move focus to it while preserving normal sequential `Tab` order.

If the prioritized content is not the expected starting point (e.g. an older pinned message instead of the latest in a chat thread), state why it appears first with visible or accessible text. Use a "Pinned message" label, not an unlabeled pin icon alone.

## Fallback Strategy

scroll-initial-target: Limited availability. Chrome 133 (Feb 2025), Edge 133 (Feb 2025). Unsupported: Firefox, Safari.

For browsers without the API, use a JavaScript fallback with `DOMContentLoaded` to scroll the element into view when HTML parsing completes, faster than waiting for all images and resources. Alternatively, place the script at the end of `<body>` to avoid the event listener.

```javascript
/**
 * Progressive Enhancement Fallback
 */
document.addEventListener("DOMContentLoaded", () => {
  // Check for native CSS support
  if (!CSS.supports("scroll-initial-target", "nearest")) {
    const feedTarget = document.querySelector(".item.target");
    if (feedTarget) {
      // 'block: center' ensures the featured media is centered in view
      feedTarget.scrollIntoView({ behavior: "instant", block: "center" });
    }
  }
});
```

### Fallbacks & browser support for focusgroup

focusgroup: Limited availability. Chrome 150 (Jun 2026), Edge 150 (Jul 2026). Unsupported: Firefox, Safari.

Load `@microsoft/focusgroup-polyfill` only when native support is missing:

```js
if (!(Object.hasOwn(HTMLElement.prototype, 'focusGroup'))) {
  const { polyfill } = await import('@microsoft/focusgroup-polyfill');
  polyfill();
}
```

- Use the `focusgroup` and `focusgroupstart` attributes, not `focusGroup`, which the polyfill does not add.
- The polyfill does not notice later hidden or shown items. Add `focusgroup="none"` while hidden.