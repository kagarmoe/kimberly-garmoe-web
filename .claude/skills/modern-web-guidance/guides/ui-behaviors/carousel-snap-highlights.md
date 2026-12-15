# Carousel Snap Highlights
Scroll-state container queries style elements by current scroll state, like "stuck" (via sticky positioning)/"snapped" (via scroll snapping). This lets carousel/gallery experiences where active item is visually distinguished without JavaScript intersection observers/scroll event listeners.
### Core implementation
To highlight snapped items, establish scroll-snap container, define snap targets as scroll-state containers, then query state to style descendants.
#### 1. Establish the scroll snap container
Parent container must let `scroll-snap-type`.
```html
<div class="carousel">
  <div class="carousel-item">
    <div class="card">Product 1 content</div>
  </div>
  <div class="carousel-item">
    <div class="card">Product 2 content</div>
  </div>
</div>
```

```css
.carousel {
  display: flex;
  overflow-x: auto;
  /* MANDATORY: Enable scroll snapping on the container */
  scroll-snap-type: x mandatory;
}
```
#### 2. Define snap targets as scroll-state containers
Each carousel item tracked for snapping must be `scroll-state` container.
```css
.carousel-item {
  /* Define where the item snaps within the container */
  scroll-snap-align: center;
  
  /* MANDATORY: Establish this element as a scroll-state query container */
  container-type: scroll-state;
}
```
#### 3. Query the `snapped` state
Because container queries style descendants, apply highlight styles to element *inside* snap target. Since scroll container overflows on x axis, use `scroll-state(snapped: x)` query. MANDATORY: Wrap styles in ` @media (prefers-reduced-motion: no-preference)` to show effect only to users who did not request reduced motion. Depending on use case may retain portions of effect, but here cards flash from white to blue in way may harm some users, so disable it completely.
```css
/* Specify transition outside of queries so that it is applied regardless of state.  */
.card {
  transition:
    scale 0.4s cubic-bezier(0.25, 0.8, 0.25, 1),
    background-color 0.4s,
    color 0.4s,
    box-shadow 0.4s;
}
/* 
Only show the effect for users not requesting reduced motion. Disable completely, including the color change, as it causes a flash that may be problematic.
*/
@media (prefers-reduced-motion: no-preference) {
  /* Style the content when its parent .carousel-item is snapped on the x axis */
  @container scroll-state(snapped: x) {
    .card {
      background: #007bff;
      color: white;
      scale: 1.15;
      box-shadow: 0 10px 25px rgba(0, 123, 255, 0.3);
    }
  }
}

/* MANDATORY Copy-Paste Safety: Disable highlight scaling/flashing for motion sensitive users */
@media (prefers-reduced-motion: reduce) {
  .card {
    transition: none !important;
    scale: 1 !important;
  }
}
```
`snapped` descriptor queries specific axes: `x`, `y`, `inline`, `block`, `both`.
### Accessibility
* DON'T use `scroll-state` as way to have people select option.
* AVOID: With `scroll-state` with interactive elements. Visual highlights for snapped items can improve UX, but snapped item isn't exposed to accessibility tree. Do not use snapping as content selection; visual theme on snapped item must not convey active/focused state. A sufficiently contrasting keyboard focus ring (at least 3:1 against adjacent colors) must be distinct from `snapped` highlight. If snapped item is interactive, use other standard accessibility practices. Snapping happens from scrolling, doesn't move keyboard focus. If focus moves to element inside scroll container, container may scroll and change snapped item, may not be focused item. This can confuse users; is why interactive elements in container are discouraged.
> [!NOTE]
> This pattern isn't traditional auto-advancing carousel where users cannot pause/stop transitions, fails to communicate visible information to screen readers. If intended use is single-slide carousel with automatic transitions, don't use this technique; it lacks required accessibility information. Use tab-like implementation instead: keyboard-operable, pausable/stoppable, conveying semantic name, role, and state to screen readers. Accessible carousels are highly nuanced/context-dependent; refer to established accessibility standards and perform thorough user testing for production. Ensure non-highlighted content isn't inadvertently difficult to perceive. E.g., don't make non-highlighted gallery items greyscale with low opacity, gaining adequate contrast only when snapped/highlighted. Content must always have sufficient contrast to be perceivable and show there is more content to navigate to. For consistent operability over browsers/assistive technology, ensure scrollable container can receive focus (`tabindex="0"`), has accessible name describing content, and appropriate role (like `role="region"`).
```html
<div class="carousel-snap" role="region" aria-label="Highlights" tabindex="0">
  …
</div>
```
## Fallback strategies
Container scroll-state queries: Limited availability. Support: Chrome 144 (Jan 2026) and Edge 144 (Jan 2026). No support: Firefox and Safari. For browsers without scroll-state queries, give functional base experience where all items are legible even without "active" highlight.
#### Feature detection
Use `@supports` to apply enhancements only in supported browsers:
```css
@supports (container-type: scroll-state) {
  /* Enhancement styles here */
}
```
#### JavaScript fallback
If highlight is critical to UX, use `IntersectionObserver` to find snapped item. Set observed area to thin slice in carousel center with negative inline `rootMargin`. E.g., to treat element as intersecting in center 2% of carousel, set `rootMargin` to `"0px -49%"`.
```javascript
// Optional: detect support and apply a JS-based fallback
if (!CSS.supports('container-type', 'scroll-state')) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      // Toggle a class based on intersection
      entry.target.classList.toggle('is-snapped', entry.isIntersecting);
    });
  }, {
    root: document.querySelector(".carousel"),
    // Carousel item intersects if any part of the carousel item is in the middle 2% of the carousel.
    rootMargin: "0px -49%"
  });

  document.querySelectorAll('.carousel-item').forEach(item => {
    observer.observe(item);
  });
}
```
