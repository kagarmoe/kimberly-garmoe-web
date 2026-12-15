# Pull to Reveal

"Pull to reveal" is a UI pattern: content such as a search bar or refresh control starts hidden above the top of a scrollable area, and the user pulls down (scrolls up) to reveal it. Mobile and web apps often use it for search bars, filters, and other secondary controls that stay accessible but not immediately visible.

The CSS property `scroll-initial-target` implements this pattern declaratively in CSS. Set `scroll-initial-target: nearest` on the main content element. The scroll container then renders with the hidden content scrolled out of view. Previously, developers used JavaScript (`Element.scrollIntoView()`) or URL fragments (`#content-id`), both limited and tricky.

## How to Implement

To implement a pull-to-reveal pattern:

1. Ensure a scroll container: The target element must be inside a scroll container (an element with overflow that allows scrolling, such as `overflow: auto`). This can be any ancestor element, including the root `<html>` element.
2. Define the hidden element: Put the hidden content (e.g. a search bar) as the first descendant in the scroll container. It starts scrolled out of view.
3. Define the main content: Put the main content element immediately after the hidden element. The user should see it first.
4. Target the main content: Apply `scroll-initial-target: nearest` to the main content element. The scroll container renders with it scrolled into view and the hidden element above it out of view.
5. Add scroll snapping: To keep the hidden element fully visible or fully hidden (never partly scrolled), add `scroll-snap-type: y mandatory` to the scroll container and `scroll-snap-align: start` to both elements.

## Example Code: Pull to Reveal Search

```css
/**
 * ANCESTOR: Define the scroll container.
 * Scroll snapping ensures the search bar is always
 * either fully visible or fully hidden.
 */
.scroll-container {
  height: 100vh;
  overflow-y: auto;
  scroll-snap-type: y mandatory;
}

/**
 * HIDDEN ELEMENT: The search bar hidden above the fold on load.
 * It has scroll-snap-align so it snaps into place when pulled down.
 */
.search-bar {
  height: 60px;
  scroll-snap-align: start;
}

/**
 * MAIN CONTENT + TARGET: The element the user sees first.
 * scroll-snap-align makes it a valid snap point.
 * scroll-initial-target tells the browser to scroll here on
 * initial render, hiding the search bar above it.
 */
.main-content {
  scroll-snap-align: start;
  scroll-initial-target: nearest;
}
```

## Strategic Implementation & Best Practices

- MANDATORY: give every pull-to-reveal action a visible button (or menu item) that runs the same action with one click or the Enter key, as WCAG 2.5.1 Pointer Gestures requires for path-based gestures. Make each button at least 24×24 CSS pixels (WCAG 2.5.8 Target Size (Minimum)) and name it after the item it acts on.
- DO use `scroll-initial-target: nearest` to draw user attention to a specific part of a scrollable area on load and intentionally hide peripheral UI such as a search bar at the top.
- DO NOT confuse this with accessibility focus. This property moves only the visual viewport, not keyboard focus. Manage `element.focus()` manually if the target is the starting point for keyboard users.
- DO NOT use this property for a smooth "scrolling" animation on load. It is discrete and sets the position instantly during layout.
- DO NOT set `scroll-initial-target` on multiple elements in one scrollable container. If several specify `scroll-initial-target: nearest`, the browser selects the first in DOM tree order.
- DO account for the Precedence Hierarchy: A URL fragment (e.g. `example.com/#top`) and the container-level `scroll-start` property take precedence over `scroll-initial-target`.

## Fallback Strategy

scroll-initial-target: Limited availability. Chrome 133 (Feb 2025), Edge 133 (Feb 2025). Unsupported: Firefox, Safari.

For browsers without the API, use a JavaScript fallback. To pull content to reveal, bind the main content to the `start` (top) of the container.

```javascript
/**
 * Progressive Enhancement Fallback
 */
document.addEventListener("DOMContentLoaded", () => {
  // Check for native CSS support
  if (!CSS.supports("scroll-initial-target", "nearest")) {
    const targetContent = document.querySelector('.main-content');
    if (targetContent) {
      // Use behavior: "instant" to mimic the native CSS behavior
      // 'block: start' should match your CSS 'scroll-snap-align' (or expected top position)
      targetContent.scrollIntoView({ behavior: 'instant', block: 'start' });
    }
  }
});
```

