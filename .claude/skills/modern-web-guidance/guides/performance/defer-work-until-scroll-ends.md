# Defer Work Until Scroll Ends

Web scrolling must be smooth and responsive. Heavy tasks during scrolling saturate the main thread: layout recalculations, analytics beacons, dynamic DOM updates. This drops frames and thrashes layout.

Developers used `setTimeout()` to debounce `scroll` and guess when scrolling ends, but these debounced functions are unreliable and can fire while the user still scrolls.

`scrollend` is reliable and performance-driven. The browser fires it when a scroll rests, all transitions finish, and a touch gesture ends.

## How to Implement

To implement a defer-work pattern:

1. **Set Up a Scrollable Container**: Create a container with `overflow: auto` or `overflow: scroll`.
2. **Listen for `scroll` events**: Use only for basic dynamic metrics or informative layout styling. Do not run heavy work here.
3. **Listen for `scrollend` events**: Register a `scrollend` callback on the scroll container or the document.
4. **Execute Expensive work in the callback**: Fetch dynamic content or trigger full DOM layouts here.

## Example Code

```css
.scroll-container {
  height: 300px;
  overflow-y: auto;
}
```

```javascript
const scroller = document.querySelector('.scroll-container');

// 1. Informative feedback during scroll
scroller.addEventListener('scroll', () => {
  // Avoid dynamic heavier data updates here
  console.log('Scrolling dynamically... updates deferred');
});

// 2. Safe callback when scrolling rests
scroller.addEventListener('scrollend', () => {
  // Run layout recalculations or analytical beacons updates here
  const currentVisibleSection = findMostVisibleSection(scroller);
  fetchAdditionalData(currentVisibleSection);
});
```

## Strategic Implementation & Best Practices

- **DO** use `scrollend` instead of debounced `scroll` events for layout data beacons or dynamic content fetches.
- **DO** consider pairing with `scrollSnapChange` or `scrollSnapChanging` snap interactions for carousels or testimonial slides.
- **DO NOT** bundle layout-dependent dynamic updates inside dynamic visual scroll callbacks.
- **DO** note that visual viewport zooming and scrolling trigger `scrollend` correctly.

## Fallback Strategy

Baseline status for scrollend: Newly available. It's been Baseline since 2025-12-12.
Supported by: Chrome 114 (May 2023), Edge 114 (Jun 2023), Firefox 109 (Jan 2023), and Safari 26.2 (Dec 2025).

For unsupported browsers, fall back to a debounced `scroll` event with `setTimeout` that dispatches a custom `scrollend` event.

```javascript
function initializeDemo() {
  const scroller = document.querySelector('#scroller');
  scroller.addEventListener('scrollend', () => {
    // Safe execution
  });
}

if ('onscrollend' in window) {
  initializeDemo();
} else {
  initializeDemo();
  const scroller = document.querySelector('#scroller');
  scroller.addEventListener('scroll', () => {
    clearTimeout(window.scrollendtimer);
    window.scrollendtimer = setTimeout(() => {
      scroller.dispatchEvent(new CustomEvent('scrollend'));
    }, 100);
  });
}
```
