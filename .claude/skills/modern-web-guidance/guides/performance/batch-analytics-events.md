# Debounce and batch multiple analytics events

Most analytics, telemetry, and Core Web Vitals data is lower priority than user response. Defer sending it until user leaves page. Exception: if you need real-time updates, timeliness matters.

To send real-time updates with few beacons, use `fetchLater()` with `activateAfter`. This debounces and batches analytics events in time window into one beacon. Browser sends it reliably even if user leaves page before timeout expires.

## How to implement

1. **Schedule request:** When analytics data is available, call `fetchLater()` with your payload and `activateAfter` value. Browser queues data for sending after time, or earlier if user leaves page.

2. **Batch multiple events together:** If new event occurs before `activateAfter` timeout expires, abort scheduled request. Call `fetchLater()` again with same `activateAfter` value and full event queue in one payload.

3. **Reset event queue when timeout expires:** If new event occurs after beacon has sent (`fetchLater()` result's `activated` value is `true`), reset event queue.

4. **Let browser handle rest:** If user navigates away or closes tab before `activateAfter` timeout expires, browser still sends payload from your latest `fetchLater()` call.

## Example code

This code tracks `load` and `click` events and batches all events within 10-second timeout.

```javascript
// Replace with your analytics endpoint.
const ANALYTICS_ENDPOINT = '/path/to/analytics/endpoint';

// Replace with a time window of your choice. All analytics events that
// occur within this time window will be batched together.
const BATCH_WINDOW = 10 * 1000;

// The maximum number of events to batch. Pick a number that is unlikely
// to overflow the fetchLater() quota for the page.
const MAX_QUEUE_SIZE = 100;

const eventQueue = [];
let fetchLaterResult;
let fetchLaterController;

function trackEvent(eventData) {
  // If the previously queued beacon has already been sent, or if the
  // max queue size has been met, reset the queue.
  if (fetchLaterResult?.activated || eventQueue.length > MAX_QUEUE_SIZE) {
    fetchLaterController = null;
    fetchLaterResult = null;
    eventQueue.length = 0;
  }

  eventQueue.push(eventData);

  // Abort any pending beacons before creating a new one.
  if (fetchLaterController) {
    fetchLaterController.abort();
  }
  fetchLaterController = new AbortController();

  // Schedule a fetch for the events to be sent when the batch window expires.
  // IMPORTANT: wrap the call in a try/catch to handle quota errors.
  try {
    fetchLaterResult = fetchLater(ANALYTICS_ENDPOINT, {
      method: 'POST',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify(eventQueue),
      signal: fetchLaterController.signal,
      activateAfter: BATCH_WINDOW,
    });
  } catch (error) {
    // Handle errors as needed.
  }
}

// Track page loads.
window.addEventListener('load', () => {
  trackEvent({type: 'page_load'});
});

// Track click events.
window.addEventListener('click', (event) => {
  trackEvent({type: 'click', target: serializeElement(event.target)});
});
```

## Best Practices

- **DO** use `fetchLater()` with `activateAfter` to batch events occur close in time.
- **DO** use `AbortController` to cancel pending fetch when new event occurs.
- **DO** avoid exceeding `fetchLater()` quota (currently roughly 64KB per origin).
- **DO** wrap `fetchLater()` calls in `try/catch` for quota errors.
- **DO** feature-detect `fetchLater()` on `globalThis` and provide fallback where unsupported.
- **DO NOT** use `ReadableStream` for request body; it errors.

## Browser support and fallback strategies

Support for fetchLater: Limited availability.
Supported by: Chrome 135 (Apr 2025) and Edge 135 (Apr 2025).
Unsupported in: Firefox and Safari. Fallback strategy is typically required.

`fetchLater()` improves reliability and performance. Use it when browser supports it.

### `fetchLater()` polyfill

Use this minimal `fetchLater()` polyfill in unsupporting browsers.

One behavior differs: instead of sending when user leaves page, it sends when `visibilityState` changes to "hidden". This is most reliable end-of-session signal widely available today.

```js
globalThis.fetchLater ??= function fetchLater(url, init = {}) {
  let timeoutHandle;
  let activated = false;

  function sendNow() {
    if (!(init.signal && init.signal.aborted)) {
      // Use fetch keepalive if the browser supports it or if custom fetch
      // parameters are specified (e.g. custom headers or methods).
      // Otherwise fall back to `navigator.sendBeacon()`.
      if (
        'keepalive' in Request.prototype ||
        init.method !== 'POST' ||
        init.headers
      ) {
        fetch(url, Object.assign({}, init, {keepalive: true}));
        activated = true;
      } else {
        activated = navigator.sendBeacon(url, init.body);
      }
    }
    destroy();
  }

  function destroy() {
    document.removeEventListener('visibilitychange', sendNow);
    clearTimeout(timeoutHandle);
  }

  if (document.visibilityState === 'hidden') {
    // If the beacon was created while the page is already hidden, send data
    // ASAP but wait until the next microtask to allow all sync code to run.
    queueMicrotask(sendNow);
  } else {
    document.addEventListener('visibilitychange', sendNow);

    if (typeof init.activateAfter === 'number' && init.activateAfter >= 0) {
      timeoutHandle = setTimeout(sendNow, init.activateAfter);
    }
  }

  if (init.signal) {
    init.signal.addEventListener('abort', destroy);
  }

  return {
    get activated() {
      return activated;
    },
  };
};
```
