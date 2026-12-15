# State-Aware Sticky Headers

Sticky headers often need an appearance change when "stuck" to keep readability or save space. JavaScript scroll listeners can cause performance issues. Modern CSS handles this natively with **Scroll State Queries**.

## Implementation Steps

### 1. Create the Sticky Container
Use a container that is both sticky element and scroll state query container.

```html
<!-- Wrap in a section to define the containment area for the sticky element -->
<div class="section">
  <div class="sticky-container">
    <div class="sticky-header">
      Section Header
    </div>
  </div>
  <div class="content">
    <!-- Content goes here -->
  </div>
</div>
```

### 2. Apply CSS for Sticky Behavior and Container Type
Set `container-type: scroll-state` on the `position: sticky` element, not its scrollable ancestor. Always specify `container-name`: nested queries collide without names. Combine with size queries, e.g. `container-type: scroll-state inline-size`.

```css
.sticky-container {
  position: sticky;
  top: 0;
  /* MANDATORY: Always specify a container name to avoid collisions if CQs are nested */
  container-type: scroll-state;
  container-name: section-header;
  z-index: 10;
}

.sticky-header {
  /* Base styles for the header */
  background: #f0f0f0;
  padding: 20px;
  transition: background-color 0.3s, box-shadow 0.3s;
}
```

**Important:** **Descendants** of the scroll-state container query the state. `@container` styles apply to children (like `.sticky-header`), not `.sticky-container` itself; an element cannot use its own scroll-state query.

Set `scroll-padding-top` on the scrollport to at least the sticky element height. This keeps focused controls visible below sticky content, per WCAG 2.4.11 Focus Not Obscured (Minimum).

```css
html {
  /* Accounts for the height of the header */
  scroll-padding-top: var(--header-height); 
}
```


### 3. Target the Stuck State
Use `@container scroll-state(...)` query to style header when stuck.

```css
/* Apply styles when the named container is stuck at the top */
@container section-header scroll-state(stuck: top) {
  .sticky-header {
    background: #0056b3;
    color: white;
    box-shadow: 0 4px 6px rgb(0 0 0 / 0.15);
  }
}
```

**Tip:** Use logical properties like `stuck: block-start` or `stuck: inline-start` for internationalization (i18n) and right-to-left (RTL) layouts by querying flow-relative edges.

### Notes on Dimension Changes

Without scroll anchoring disabled, changing layout properties (height, padding, font-size) when stuck can flicker. Scroll anchoring on content below compensates for the layout change, pushing the element out of its stuck position and causing oscillation.

Disable scroll anchoring on parent of sticky element to avoid this:

```css
.section {
  overflow-anchor: none;
}
```

Apply `overflow-anchor: none` to the direct parent of `position: sticky`, not `:root` or `body`, which disables scroll anchoring page-wide. Then you can change any property when stuck, including box-model and transforms.

DO NOT: Rely on `overflow-anchor: none` for **bottom**-stuck elements. Scroll anchoring compensates only for shifts above the scroll position, so it has no effect there. Avoid changing box-model properties when a bottom-stuck header is stuck.

### Fallback strategies
Browser support for Container scroll-state queries: Limited availability.
Supported by: Chrome 144 (Jan 2026) and Edge 144 (Jan 2026).
Unsupported in: Firefox and Safari.

Scroll state queries are progressive enhancement. Without `container-type: scroll-state`, the header still sticks (via `position: sticky`) but does not transform. This suffices for most use cases.

If stickiness is not essential but unstyled `position: sticky` is worse than none, wrap `position: sticky` and related declarations in `@supports`:

```css
.sticky-container {
  @supports (container-type: scroll-state) {
	  position: sticky;
	  top: 0;
	  container-type: scroll-state;
	  container-name: section-header;
	  z-index: 10;
	}
}
```
**Tip:** If "stuck" styling needs a different background for readability, make default styling work everywhere (Progressive Enhancement). If you need a fallback, gate `position: sticky` itself inside `@supports (container-type: scroll-state)`.

If the visual change is critical (e.g. stuck state adds a background or compaction needed for readability), use a JavaScript fallback with `IntersectionObserver`. Duplicate styles under `.is-stuck`. This polyfill checks `getComputedStyle` to find the correct scroll container (default viewport), matching `@container scroll-state(stuck: top)`:

```javascript
function getScrollParent(node) {
  if (node == null || node === document.body || node === document.documentElement) {
    return null; // default to viewport
  }
  if (node.scrollHeight > node.clientHeight || node.scrollWidth > node.clientWidth) {
    const overflow = getComputedStyle(node).overflow;
    if (overflow !== 'visible' && overflow !== 'clip') {
      return node;
    }
  }
  return getScrollParent(node.parentNode);
}

document.querySelectorAll('.sticky-container').forEach(container => {
  const root = getScrollParent(container);
  
  const topOffset = parseFloat(getComputedStyle(container).top) || 0;
  
  const observer = new IntersectionObserver(
    ([e]) => {
      // Toggle the fallback class on the sticky header container
      e.target.classList.toggle('is-stuck', e.intersectionRatio < 1);
    },
    { 
      root: root,
      threshold: [1],
      rootMargin: `-${topOffset + 1}px 0px 0px 0px` 
    }
  );
  
  observer.observe(container);
});
```

*Note: This generic IntersectionObserver pattern also works as polyfill for `scroll-state(scrollable)` query.*
