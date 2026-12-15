# Triggering Effects After Programmatic Scrolling Completes

When you programmatically scroll to section or element (especially with `behavior: 'smooth'`), triggering follow-up action immediately (e.g. flashing highlight, starting entry animation, or moving focus) runs effect while target is still off-screen or mid-scroll.

Previously, developers guessed scroll duration with `setTimeout()` (too early on long scrolls, too late on short ones) or wrapped `scrollend` event listener in `Promise` with fallback timer. `scrollend` does not fire when target is already in view and no scrolling occurs.

Programmatic scroll methods on `Element` (`scrollIntoView()`, `scroll()`, `scrollTo()`, `scrollBy()`) and `Window` (`scroll()`, `scrollTo()`, `scrollBy()`) return `Promise` resolves when scroll completes. If target is already at requested position and no scrolling is needed, `Promise` resolves immediately.

## Implementation

1. **Mark handler as `async`**: Use `async` function for event listener or navigation handler triggers scroll.
2. **Await scroll method directly**: Call `await element.scrollIntoView({ behavior: 'smooth', ... })` (or `await element.scrollTo(...)`, `await window.scrollTo(...)`, etc.). Execution pauses until browser finishes scroll animation and position settles.
3. **Apply post-scroll effect**: Toggle highlight class, start animation, or move focus after `await`.

## Interrupted Scrolls & Focus Management

- **Handling rapid / interrupted scrolls**: If new scroll starts on same scroll container before ongoing smooth scroll finishes, browser aborts ongoing smooth scroll and **resolves** (does not reject) all pending scroll promises on container. To suppress post-scroll effect for superseded scrolls when user clicks rapidly, track incrementing operation ID and return early after `await` if newer scroll started:

```javascript
let currentScrollId = 0;
const sections = document.querySelectorAll('section');

async function scrollToAndHighlight(targetElement) {
  const scrollId = ++currentScrollId;
  sections.forEach((sec) => sec.classList.remove('highlight'));

  await targetElement.scrollIntoView({ behavior: 'smooth', block: 'center' });

  // Abort follow-up effect if another scroll was triggered while awaiting
  if (scrollId !== currentScrollId) return;

  targetElement.classList.add('highlight');
}
```

- **Focusing target after scrolling**: When moving keyboard focus to target (or heading inside it with `tabindex="-1"`) after `await targetElement.scrollIntoView(...)`, pass `{ preventScroll: true }` to `focus()` so focus does not start second, competing scroll:

```javascript
await targetElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
targetHeading.focus({ preventScroll: true });
```

## Constraints & Best Practices

- **MANDATORY**: Await `Promise` returned directly by `scrollIntoView()`, `scroll()`, `scrollTo()`, or `scrollBy()` instead of guessing durations with `setTimeout()`.
- **DO NOT** wrap `scrollend` in manual `new Promise()` as your primary implementation. `scrollend` does not fire when target is already in view and no scroll distance is traveled, whereas scroll method promises resolve automatically in case.
- **DO**: Pass `{ preventScroll: true }` when calling `.focus()` after awaiting scroll method, so browser does not jump or scroll again.
- **DO**: Guard post-scroll effects with request token if rapid interactions can trigger overlapping smooth scrolls on same container, since interrupting smooth scroll resolves (not rejects) previous promise.
- **Known Chrome bug with root scroller**: Chrome has bug where `Promise` from `scrollIntoView()` resolves too early when document's root scroller scrolls. Awaiting `scrollIntoView()` on nested scroll container works as expected. Don't wrap your content in scroll container, e.g. `div` with `overflow-y: auto`, as workaround.

## Accessibility considerations

Ensure control triggers scrolling has appropriate role. If scrolling redirects user elsewhere in current context, use `<a>` element with `href` attribute so it gets implicit `link` role and expected keyboard interactions. Redirect focus to scrolled-to location so people can continue navigating from there.

**DON'T** provide important information solely through visual design updates after programmatic scrolling. If interaction conveys important information, make it available in sufficiently contrasting text and convey it to screen reader users with ARIA live region.

## Fallback strategies

Support for Scroll method promises: Limited availability.
Supported by: Chrome 150 (Jun 2026) and Edge 150 (Jul 2026).
Unsupported in: Firefox and Safari.

In browsers without scroll method promises, `scrollIntoView()`, `scroll()`, `scrollTo()`, and `scrollBy()` return `undefined`, not `Promise`.

- **Progressive enhancement (default `await` behavior)**: `await undefined` is valid JavaScript resolves immediately on next microtask, so `await element.scrollIntoView({ behavior: 'smooth' })` does not throw in unsupported browsers. It degrades gracefully by running post-scroll code as soon as scrolling begins. For non-critical visual flourishes like temporary highlight, this is often sufficient.
- **Faithful fallback (`scrollend` + timeout)**: If your Baseline target lacks `scroll-promises` and post-scroll action must wait until scrolling finishes in older browsers, check whether return value is `Promise` (`result instanceof Promise`). When it is `undefined`, wait for `scrollend` event on scroll container with short fallback timeout in case element is already in view and no scrolling occurs:

```javascript
function scrollIntoViewAsync(element, options, scroller = window) {
  const result = element.scrollIntoView(options);

  // Feature detect: in supporting browsers, scrollIntoView() returns a Promise
  if (result instanceof Promise) {
    return result;
  }

  // Fallback for browsers where scrollIntoView() returns undefined
  return new Promise((resolve) => {
    let timeoutId;

    const finish = () => {
      clearTimeout(timeoutId);
      scroller.removeEventListener('scrollend', finish);
      scroller.removeEventListener('scroll', onScroll);
      resolve();
    };

    const onScroll = () => {
      // Restart the idle timer on every scroll event. If scrollend never fires
      // (browsers without scrollend support), this resolves once scrolling goes idle.
      clearTimeout(timeoutId);
      timeoutId = setTimeout(finish, 100);
    };

    scroller.addEventListener('scrollend', finish, { once: true });
    scroller.addEventListener('scroll', onScroll, { passive: true });

    // If no scroll event fires within the idle window (e.g., already in view), resolve.
    // 100ms is an example value; it only needs to exceed the gap between scroll events.
    timeoutId = setTimeout(finish, 100);
  });
}
```
