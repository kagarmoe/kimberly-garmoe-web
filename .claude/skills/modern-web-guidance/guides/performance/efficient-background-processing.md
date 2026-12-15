# Efficient Background Processing

Pause heavy background tasks when a component is not rendered, saving system resources and battery.

## Overview

`content-visibility: auto` lets the browser skip rendering calculations for elements far outside the viewport. When the browser skips or resumes rendering an element, it fires `contentvisibilityautostatechange` on it.

Listen to this event to pause expensive operations—`<canvas>` animations, WebGL rendering, high-frequency WebSocket polling—when unneeded, and resume just in time when the browser prepares to display the content.

### `contentvisibilityautostatechange` vs. `IntersectionObserver`

Use the right API for the job:

- Use `IntersectionObserver` for application logic tied to exact viewport visibility (e.g., lazy-loading data, infinite scroll triggers).
- Use `contentvisibilityautostatechange` for rendering-heavy work (e.g., complex canvas updates, heavy DOM mutations). It ties to the browser rendering lifecycle and fires when pre-rendering starts (the pre-render margin), so content is ready when seen.

## Implementation

### 1. Apply CSS Content Visibility

Set `content-visibility: auto` on the heavy container with a placeholder size to prevent scrollbar jumping.

```css
.heavy-component {
  /* Defer rendering work when off-screen */
  content-visibility: auto;
  
  /* Mandatory: Provide a placeholder size to prevent layouts shifts.
    - 'auto' is optional and enables the browser to remember the actual size
      once rendered. It must be paired with a <length> value to be used for
      the first render.
    - 'none' tells the browser not to apply any intrinsic width to this element.
      It can be used for either the height or the width value.
    - '500px' is the estimated height of this element. This can be any valid
      CSS <length> value. Replace it with the expected height of your
      component.
   */
  contain-intrinsic-size: auto none auto 500px;
}
```

### 2. Listen for State Changes

Add a `contentvisibilityautostatechange` listener to pause or resume background tasks.

> [!IMPORTANT]
> `contentvisibilityautostatechange` does not bubble in some browser implementations. To handle it reliably, either:
>
> - Attach the listener directly to the element with `content-visibility: auto` applied.
> - Use a capturing listener (`{ capture: true }`) when delegating events to a parent container.

```javascript
const component = document.querySelector('.heavy-component');

// Option 1: Direct listener (recommended)
component.addEventListener('contentvisibilityautostatechange', (event) => {
  if (event.skipped) {
    // The browser skipped rendering this content.
    // DO NOT perform heavy mutations or animation loops here.
    stopSimulation();
    pauseWebSocketPolling();
  } else {
    // The browser is about to render the content.
    // Resume your work so it is ready when visible.
    startSimulation();
    resumeWebSocketPolling();
  }
});

// Option 2: Capturing listener for event delegation
document.addEventListener('contentvisibilityautostatechange', (event) => {
  if (event.target.matches('.heavy-component')) {
    if (event.skipped) {
      stopSimulation();
    } else {
      startSimulation();
    }
  }
}, { capture: true });
```

### Fallback strategies

content-visibility: Newly available, Baseline since 2025-09-15.
Supported: Chrome 108 (Nov 2022), Edge 108 (Dec 2022), Firefox 130 (Sep 2024), and Safari 26 (Sep 2025).

`content-visibility` and `contentvisibilityautostatechange` are progressive enhancements. Without support:
- The CSS property is ignored, and content renders normally.
- The event never fires, so background tasks continue normally without optimization.

To pause tasks on older browsers, fall back to `IntersectionObserver` as a rough approximation, saving battery and CPU too.

```javascript
// Fallback using IntersectionObserver for older browsers
const target = document.getElementById('target-container');

// Check if content-visibility is supported
const isSupported = 'contentVisibility' in document.documentElement.style;

if (!isSupported) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        // The element is close to the screen. Start work!
        startSimulation();
      } else {
        // The element is far away. Pause work!
        stopSimulation();
      }
    });
  }, {
    // Use rootMargin to start rendering before it hits the screen
    rootMargin: '200px'
  });

  observer.observe(target);
}
```
