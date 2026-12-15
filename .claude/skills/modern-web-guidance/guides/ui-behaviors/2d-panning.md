# Two-Dimensional Panning

Browsers apply scroll axis-locking ("railing") to 2D scroll containers: when a gesture starts mainly along one axis, the browser locks to that axis and ignores perpendicular deltas, often for the rest of the gesture.

This creates friction on 2D panning surfaces (maps, zoomed images, infinite canvases, node graphs, large data grids), including diagonal and sequential two-axis panning (curved, circular, or L-shaped paths). CSS `scroll-axis-lock` disables the heuristic on a native scroll container while preserving compositor-thread scrolling, momentum physics, native scrollbars, and keyboard navigation.

## Implementation

### 1. Disable axis-locking and contain overscroll on the two-dimensional scroll container

Apply `scroll-axis-lock: none` to the element establishing the 2D scroll container (`overflow: auto` or `overflow: scroll`). Default `auto` allows railing when a gesture starts mainly along one axis; `none` prevents railing across touchscreens, trackpads, and mouse wheels.

Pair it with `overscroll-behavior: none` (or `overscroll-behavior: contain`) to stop edge scrolling chaining to the parent page and accidental browser overscroll navigation (horizontal back/forward swipe, pull-to-refresh).

### 2. Preserve keyboard focusability and accessibility

A 2D panning surface often has no focusable children (e.g. a map or zoomed image). Add `tabindex="0"`, an appropriate `role` and accessible label, and a visible `:focus-visible` indicator so keyboard users can focus it and pan with Arrow keys.

## Example Code

```html
<!-- Make the 2D scroll container keyboard-focusable and labeled so keyboard
     users can focus the viewport and pan in all directions with Arrow keys. -->
<div class="pan-viewport" tabindex="0" role="region" aria-label="Interactive canvas">
  <div class="pan-surface">
    <!-- 2D overflowing content (map tiles, zoomed image, canvas nodes, or grid) -->
  </div>
</div>
```

```css
.pan-viewport {
  /* Example viewport dimensions; adjust to fit your layout. */
  inline-size: 100%;
  block-size: 500px;

  /* MANDATORY: Establish a scroll container that can overflow on both axes. */
  overflow: auto;

  /* MANDATORY: Prevent browser scroll axis-locking ("railing") from kicking in
     so 2D gestures never get locked to a single axis. */
  scroll-axis-lock: none;

  /* Contain scrolling and prevent accidental swipe navigations at edges
     (use `none` or `contain`). */
  overscroll-behavior: none;
}

/* Provide a clear focus indicator when keyboard users focus the viewport. */
.pan-viewport:focus-visible {
  outline: 3px solid #005fcc;
  outline-offset: 2px;
}

.pan-surface {
  /* Example surface dimensions larger than .pan-viewport in both axes. */
  inline-size: 3000px;
  block-size: 3000px;
}
```

## Best Practices & Constraints

- **Apply it to the scroll container itself, not an ancestor wrapper**: `scroll-axis-lock` is not inherited, so setting it on a wrapper has no effect on descendant scroll containers.
- **Contain overscroll**: `overscroll-behavior: none` or `contain` stops boundary chaining to the parent page, back/forward swipe navigation, and pull-to-refresh.
- **Nested one-dimensional panels keep railing**: because the property is not inherited, a sidebar or inspector panel inside `.pan-viewport` keeps `scroll-axis-lock: auto`.
- **Keep `auto` on standard vertical feeds, articles, and one-dimensional lists**: it prevents unintended perpendicular drift.
- **Do not set `touch-action` unconditionally**: it controls whether the browser handles touch gestures at all (no effect on trackpad or wheel), so restricting it disables native compositor touch scrolling. Apply it only inside `@supports not (scroll-axis-lock: none)` with the JavaScript pointer fallback, using `touch-action: pinch-zoom` (not `none`) so pinch-zoom still works (WCAG 1.4.4 Resize Text).
- **Pan with `scrollLeft` / `scrollTop`, never CSS `transform`**: `transform` breaks scroll-container behavior, including native scrollbars, boundary clamping, keyboard Arrow-key scrolling, `scroll` events, `IntersectionObserver`, and scroll-driven animations.

## Fallback strategies

Browser support for scroll-axis-lock: Limited availability.
Supported by: Chrome 153 (Sep 2026) and Edge 153 (Sep 2026).
Unsupported in: Firefox and Safari.

Choose **progressive enhancement** or a **JavaScript fallback** based on requirements:

### Option 1: Progressive Enhancement (No JavaScript)

Use progressive enhancement when native compositor-thread touch scrolling and inertial fling momentum matter more than eliminating axis-locking in unsupported browsers:

- **Supporting browsers**: no axis-locking ("railing") during scroll gestures on the 2D scroll container.
- **Unsupported browsers**: safely ignore `scroll-axis-lock: none` and keep default `auto` 2D scrolling on both axes, while railing gestures that begin predominantly along one axis.

### Option 2: JavaScript Fallback (`wheel` + `pointermove` with `scrollLeft`/`scrollTop`)

For unrestricted 2D panning in all browsers, use `@supports not (scroll-axis-lock: none)` and `CSS.supports('scroll-axis-lock', 'none')` to conditionally intercept `wheel` and pointer drag gestures.

`wheel` (`e.deltaX`, `e.deltaY`) and `pointermove` (`e.clientX`, `e.clientY`) give raw unlocked 2D deltas before axis-locking; apply them to `scrollLeft` and `scrollTop`:

- **Why `scrollLeft`/`scrollTop` instead of CSS `transform`**: keeps the element a true scroll container. The browser clamps to `[0, scrollWidth - clientWidth]` and `[0, scrollHeight - clientHeight]`, native scrollbars stay synchronized, keyboard Arrow-key scrolling works, and `scroll` events and `IntersectionObserver` fire normally.
- **Trade-offs**: `wheel` with `{ passive: false }` moves scrolling to the main thread. `touch-action: pinch-zoom` hands touch panning to the script, losing native inertial fling momentum after `pointerup`; it keeps pinch-to-zoom working, which `touch-action: none` disables.

```css
/* Only disable native touch panning when scroll-axis-lock is unsupported
   and the JavaScript pointer fallback below is active. pinch-zoom keeps
   pinch-to-zoom working. */
@supports not (scroll-axis-lock: none) {
  .pan-viewport {
    touch-action: pinch-zoom;
  }
}
```

```javascript
// Only attach the main-thread gesture fallback when native support is missing
if (!CSS.supports('scroll-axis-lock', 'none')) {
  const viewport = document.querySelector('.pan-viewport');
  let lastPointer = null;

  // 1. Trackpad and mouse wheel fallback
  viewport.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey) return; // Ctrl+wheel and trackpad pinch zoom the page
      e.preventDefault();
      viewport.scrollLeft += e.deltaX;
      viewport.scrollTop += e.deltaY;
    },
    { passive: false },
  );

  // 2. Touch and pointer drag fallback
  viewport.addEventListener('pointerdown', (e) => {
    // Ignore non-primary buttons and clicks on native scrollbars
    const rect = viewport.getBoundingClientRect();
    if (
      !e.isPrimary ||
      e.button !== 0 ||
      e.clientX - rect.left - viewport.clientLeft >= viewport.clientWidth ||
      e.clientY - rect.top - viewport.clientTop >= viewport.clientHeight
    ) {
      return;
    }
    lastPointer = { x: e.clientX, y: e.clientY };
    viewport.setPointerCapture(e.pointerId);
  });

  viewport.addEventListener('pointermove', (e) => {
    if (!lastPointer) return;
    viewport.scrollLeft -= e.clientX - lastPointer.x;
    viewport.scrollTop -= e.clientY - lastPointer.y;
    lastPointer = { x: e.clientX, y: e.clientY };
  });

  const endPointerPan = () => {
    lastPointer = null;
  };
  viewport.addEventListener('pointerup', endPointerPan);
  viewport.addEventListener('pointercancel', endPointerPan);
}
```
