# Scroll Snap Real-Time Feedback
## Overview
Users expect immediate feedback when interacting with carousels/galleries. Traditional scroll snap gives feedback only *after* gesture completes and element settles. Scroll Snap Events, specifically `scrollsnapchanging`, give real-time feedback during scroll gesture: Highlight pending snap target before user releases touch/mouse.
## Implementation
### 1. Listen for `scrollsnapchanging`
Attach `scrollsnapchanging` listener to scroll container. It fires when browser determines new snap target is likely selected.
```javascript
const container = document.querySelector('#gallery');
const thumbnails = document.querySelectorAll('.thumbnail');
const items = document.querySelectorAll('.gallery-item');

container.addEventListener('scrollsnapchanging', (event) => {
  // Highlight pending snap target during scroll for real-time feedback.
  const pendingTarget = event.snapTargetInline;
  const index = [...items].indexOf(pendingTarget);

  if (index === -1 || !thumbnails[index]) return;

  // Use lightweight class toggle to avoid layout thrashing during rapid events.
  // Note: aria-current is NOT toggled here. It tracks the settled "current"
  // item, which is updated in the scrollsnapchange handler below.
  thumbnails.forEach((thumb) => thumb.classList.remove('pending'));
  thumbnails[index].classList.add('pending');
});
```
This example uses `snapTargetInline` because gallery scrolls horizontally. For vertical scroll containers, use `snapTargetBlock`.
### 2. Listen for `scrollsnapchange`
Listen for `scrollsnapchange` to finalize state when gesture completes and element snaps. This establishes final active state.
```javascript
container.addEventListener('scrollsnapchange', (event) => {
  // Promote pending state to active on scroll completion.
  const snappedTarget = event.snapTargetInline;
  const index = [...items].indexOf(snappedTarget);

  if (index === -1 || !thumbnails[index]) return;

  // Establish final active state and clean up pending.
  thumbnails.forEach((thumb) => {
    thumb.classList.remove('pending', 'active');
    thumb.removeAttribute('aria-current');
  });
  thumbnails[index].classList.add('active');
  thumbnails[index].setAttribute('aria-current', 'true');
});
```
### 3. Sync initial state
On page load, browser may restore scroll position (e.g. History traversal/anchor link). `scrollsnapchange` and `scroll` events don't fire automatically. Run one-off geometric check to sync UI with initial scroll position.
```javascript
// Note: For item.offsetLeft to be relative to the container, 
// the container MUST be the offsetParent (e.g., `position: relative`).
const findClosestItemIndex = () => {
  // Center-distance assumes scroll-snap-align: center on items.
  // For start-aligned snap, compare scrollLeft to item.offsetLeft directly.
  const containerCenter = container.scrollLeft + container.clientWidth / 2;
  let closestIndex = 0;
  let minDistance = Infinity;

  items.forEach((item, index) => {
    const itemCenter = item.offsetLeft + item.offsetWidth / 2;
    const distance = Math.abs(containerCenter - itemCenter);
    if (distance < minDistance) {
      minDistance = distance;
      closestIndex = index;
    }
  });
  return closestIndex;
};

const initActiveItem = () => {
  const closestIndex = findClosestItemIndex();
  if (!thumbnails[closestIndex]) return;

  thumbnails.forEach((thumb) => {
    thumb.classList.remove('pending', 'active');
    thumb.removeAttribute('aria-current');
  });
  thumbnails[closestIndex].classList.add('active');
  thumbnails[closestIndex].setAttribute('aria-current', 'true');
};

if (document.readyState === 'complete') {
  initActiveItem();
} else {
  window.addEventListener('load', initActiveItem, { once: true });
}
```
## Accessibility considerations
For carousel/gallery with navigation controls:
1. Maintain parity between controls and displayed scroll-container content. Update associated control state (`aria-current="true"`) as scroll container updates, so people know current content.
2. Wrap entire component in `<section>` with accessible name. Give element `focusgroup="toolbar wrap"` property, updating its value to match visual design. This manages focus and gives roving tabindex behavior for controls.
3. Match button name to text/description in scroll-container it controls. People reading content can then understand relationship between control and displayed content.
> [!NOTE]
> This pattern isn't traditional auto-advancing carousel where users cannot pause/stop transitions, fails to communicate visible information to screen readers. For single-slide carousel with automatic transitions, don't use this technique; it lacks required accessibility information. Use tab-like implementation instead: keyboard-operable, pausable/stoppable, conveying semantic name, role, and state to screen readers. Accessible carousels are highly nuanced/context-dependent; refer to established accessibility standards and perform thorough user testing for production. For consistent operability over browsers/assistive technology, ensure scrollable container receives focus (`tabindex="0"`), has accessible name describing content, and appropriate role (like `role="region"`).
## Fallback strategies
Scroll snap events: Limited availability. Support: Chrome 129 (Sep 2024) and Edge 129 (Sep 2024). No support: Firefox and Safari. Baseline for Scroll snap: Widely available since 2020-01-15. Support: Chrome 69 (Sep 2018), Edge 79 (Jan 2020), Firefox 68 (Jul 2019), and Safari 11 (Sep 2017). For browsers without `scrollsnapchanging`, UI gives no eager feedback during scroll gesture by default, and linked UI desynchronizes from content. MANDATORY: Give fallback for browsers without support, linked UI will desynchronize from content. DO simulate real-time `scrollsnapchanging` with `scroll` event listener plus `requestAnimationFrame` and geometric distance calculations to find closest snap target during active scroll.
```javascript
if ('onscrollsnapchanging' in HTMLElement.prototype) {
  // Use native scroll snap events
} else {
  // Fallback: use scroll + requestAnimationFrame for eager feedback
  // (assumes the same container, thumbnails, items defined in step 1)
  let scrollTimeout;
  let rafId = null;

  const promotePendingToActive = () => {
    const closestIndex = findClosestItemIndex();
    if (!thumbnails[closestIndex]) return;
    thumbnails.forEach((thumb) => {
      thumb.classList.remove('pending', 'active');
      thumb.removeAttribute('aria-current');
    });
    thumbnails[closestIndex].classList.add('active');
    thumbnails[closestIndex].setAttribute('aria-current', 'true');
  };

  container.addEventListener('scroll', () => {
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = null;
      const closestIndex = findClosestItemIndex();
      if (!thumbnails[closestIndex]) return;

      // DO NOT forget to clean up stale pending classes
      thumbnails.forEach((thumb) => thumb.classList.remove('pending'));
      thumbnails[closestIndex].classList.add('pending');
    });

    // Debounce fallback for browsers that don't support scrollend
    clearTimeout(scrollTimeout);
    scrollTimeout = setTimeout(promotePendingToActive, 100);
  }, { passive: true });

  // Fallback: use Baseline `scrollend` event to promote pending to active cleanly where supported
  container.addEventListener('scrollend', () => {
    clearTimeout(scrollTimeout);
    promotePendingToActive();
  });
}
```
Geometric `scroll` + `requestAnimationFrame` fallback closely emulates native snap prediction, including programmatic scrolling. Because functions like `scrollIntoView` fire `scroll` events during execution, UI stays smoothly synchronized throughout scroll animation without custom logic.
### Fallbacks & browser support for focusgroup
Focusgroup: Limited availability. Support: Chrome 150 (Jun 2026) and Edge 150 (Jul 2026). No support: Firefox and Safari. Keep `focusgroup="toolbar wrap"` in markup. If `'focusGroup' in HTMLElement.prototype` is false, implement roving tabindex on gallery controls and manually apply `role="toolbar"` to container. Never install it when native focusgroup is present.
```js
if (!('focusGroup' in HTMLElement.prototype)) {
  document.querySelectorAll('[focusgroup~="toolbar"]').forEach(group => {
    group.setAttribute('role', 'toolbar');

    const items = () => [...group.querySelectorAll('button')]
      .filter(item => item.closest('[focusgroup]') === group)
      .filter(item => !item.disabled && item.getAttribute('aria-disabled') !== 'true');

    const syncTabIndex = () => {
      const list = items();
      let current = list.indexOf(document.activeElement);

      if (current < 0) {
        current = list.indexOf(list.find(item => item.getAttribute('aria-current') === 'true'));
      }

      list.forEach((item, index) => {
        item.tabIndex = current === index ? 0 : -1;
      });
    };

    group.addEventListener('focusin', syncTabIndex);
    group.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      const list = items();
      const current = list.indexOf(document.activeElement);
      if (current < 0) return;
      const next = (current + (event.key === 'ArrowLeft' ? -1 : 1) + list.length) % list.length;
      event.preventDefault();
      event.stopImmediatePropagation();
      list.forEach((item, index) => {
        item.tabIndex = index === next ? 0 : -1;
      });
      list[next].focus({ preventScroll: true });
    }, true);

    syncTabIndex();
  });
}
```