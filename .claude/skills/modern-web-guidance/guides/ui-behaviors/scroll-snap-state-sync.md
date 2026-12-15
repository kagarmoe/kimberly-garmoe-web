# Scroll Snap State Sync

Synchronizing UI state with a scroller snap position traditionally needed scroll listeners, offset calculations, and intersection observers. `scrollsnapchange` natively detects when a scroller settles on a new snap target, helping synchronize sidebars or highlight the active table of contents section.

## Implementation

### 1. Configure Scroll Snap in CSS
The container needs `scroll-snap-type` and children with `scroll-snap-align` for browser tracking. In a long article, snap section headers to viewport top.

```css
main {
  /* Enable scroll snapping on the container */
  scroll-snap-type: y proximity;
  overflow-y: auto;
}

h2 {
  /* Define how headers align when snapped */
  scroll-snap-align: start;
}
```

### 2. Listen for Snap Changes
Use `scrollsnapchange` on the scroll container to react when scrolling settles on a new element, such as highlighting the active table of contents link.

```html
<!-- MANDATORY: Wrap table of contents links inside a proper navigation landmark -->
<nav aria-label="Table of contents">
  <ul>
    <li><a href="#section-1" aria-current="location">Section 1</a></li>
    <li><a href="#section-2">Section 2</a></li>
  </ul>
</nav>
```

```javascript
const main = document.getElementById('main');
const links = document.querySelectorAll('nav a');

function setActiveLink(id) {
  for (const link of links) {
    if (link.getAttribute('href') === `#${id}`) {
      link.setAttribute('aria-current', 'location');
    } else {
      link.removeAttribute('aria-current');
    }
  }
}

// The event fires when the scroller settles on a new snap target
main.addEventListener('scrollsnapchange', (event) => {
  // Use snapTargetBlock for vertical or snapTargetInline for horizontal
  const snappedHeader = event.snapTargetBlock;

  if (snappedHeader) {
    setActiveLink(snappedHeader.id);
  }
});
```

## Accessibility

> [!CAUTION]
> Scroll Snap Events can visually synchronize other content to scroller state, but do not expose that programmatically. Reflect element relationships, active states, and live content in the Accessibility Tree.

Ensure active table of contents links use `aria-current="true"` or `aria-current="location"`.

With `mandatory` in `scroll-snap-type`, content between snap points can become inaccessible when longer than the screen.

After anchor selection, apply `tabindex="-1"` to the target element so keyboard users can focus it, scroll the container, or navigate from it.

```html
<li><a href="#section-2">Section 2</a></li>
…
<!-- Adding a tabindex="-1" attribute to the heading will mean that it can receive focus after being navigated to -->
<h2 id="section-2" tabindex="-1">Section 2</h2>
```

For consistent browser and assistive technology operability, make the container focusable (`tabindex="0"`) with an accessible name and an appropriate role (such as `role="region"`) if it has no implicit role (as `<main>` does).

## Fallback strategies

Browser support for Scroll snap events: Limited availability.
Supported by: Chrome 129 (Sep 2024) and Edge 129 (Sep 2024).
Unsupported in: Firefox and Safari.

If `scrollsnapchange` is unsupported, use `IntersectionObserver` to detect element currently at scroller top. This differs from `scrollsnapchange`: it triggers during scrolling, not only when scrolling settles.

```javascript
// Feature detect support for scroll snap events
if (!('onscrollsnapchange' in HTMLElement.prototype)) {
  const headers = main.querySelectorAll('h2');
  const observer = new IntersectionObserver(
    () => {
      // Account for any top border on the scroll container so scrollportTop
      // matches the IntersectionObserver root's padding-box top.
      const scrollportTop =
        main.getBoundingClientRect().top + main.clientTop;
      const topEntry = [...headers].reduce((currentTop, header) => {
        // Use the bottom to handle scrolling up, when the top is still offscreen
        const { bottom } = header.getBoundingClientRect();
        // Exclude targets whose bottom has scrolled past the 1px top rootMargin
        if (bottom <= scrollportTop + 1) return currentTop;
        if (!currentTop) return header;
        return bottom < currentTop.getBoundingClientRect().bottom
          ? header
          : currentTop;
      }, undefined);
      if (topEntry) setActiveLink(topEntry.id);
    },
    {
      root: main,
      // Inset top by 1px so adjacent sections stop intersecting when snapped to start
      rootMargin: '-1px 0px 0px 0px',
      // Fire both when a target exits/enters (0) and when a heading settles into view (0.9)
      threshold: [0, 0.9],
    },
  );

  // Observe all snap targets (e.g., section headers)
  headers.forEach((header) => observer.observe(header));
}
```
