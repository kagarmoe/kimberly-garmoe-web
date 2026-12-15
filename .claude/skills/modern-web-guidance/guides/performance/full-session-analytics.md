# Reliably measure full-session analytics and telemetry

To reliably track analytics, Core Web Vitals, and telemetry across a user's full page visit (not only until page load), use `fetchLater()`.

`fetchLater()` reliably sends data when no response is needed and delivery timing is not urgent: user analytics, telemetry, error tracking, and performance metrics like Core Web Vitals.

Older techniques such as an `<img>` pixel in an `unload` listener are unreliable (especially mobile) and can hurt performance by making pages ineligible for bfcache.

## How to implement

1. **Schedule the request:** When data is available, call `fetchLater()` with your payload to queue later delivery.

2. **Update the payload as needed:** If more data arrives or state changes, abort the previous request and call `fetchLater()` with the updated snapshot.

3. **Let the browser handle the rest:** On navigation away or tab close, the browser reliably sends the payload from your latest `fetchLater()` call.

## Example code

This measures visit duration with `fetchLater()`, queuing a new beacon every 10 seconds with updated duration.

```javascript
const ANALYTICS_ENDPOINT = '/path/to/analytics/endpoint';

const sessionData = {
  duration: 0,
  id: crypto.randomUUID(),
};

let fetchLaterController = null;

function queueBeacon() {
  // Abort any pending beacons before creating a new one.
  if (fetchLaterController) {
    fetchLaterController.abort();
  }
  fetchLaterController = new AbortController();

  // Update session duration to the current page time.
  sessionData.duration = performance.now();

  // Schedule a fetch for the data payload to be sent later.
  // IMPORTANT: wrap the call in a try/catch to handle quota errors.
  try {
    fetchLater(ANALYTICS_ENDPOINT, {
      method: 'POST',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify(sessionData),
      signal: fetchLaterController.signal,
    });
  } catch (error) {
    // Handle errors as needed.
  }
}

// Update the session data and queue a new beacon every 10 seconds.
setInterval(queueBeacon, 10000);
```

## Best Practices

- **DO** use `fetchLater()` when no response is necessary and immediate delivery is not critical.
- **DO** use an `AbortController` to cancel a pending fetch when data needs updating before the user leaves.
- **DO** minimize payload size to avoid exceeding the quota (currently roughly 64KB per origin).
- **DO** wrap `fetchLater()` calls in `try/catch` to handle quota errors.
- **DO** feature detect `fetchLater()` on `globalThis` and implement a fallback without the API.
- **DO NOT** use a `ReadableStream` body. It causes an error.

## Browser support and fallback strategies

Browser support for fetchLater: Limited availability.
Supported by: Chrome 135 (Apr 2025) and Edge 135 (Apr 2025).
Unsupported in: Firefox and Safari.

A fallback is required if `fetchLater()` misses your Baseline target, though use `fetchLater()` when supported for reliability and performance.

The recommended fallback is the polyfill below; it handles unsupported browsers with `fetch()` + `keepalive` or `navigator.sendBeacon()`. Your code MUST call `fetchLater()` directly—never call `fetch()`, `sendBeacon()`, or other beacon APIs yourself.

### `fetchLater()` polyfill

Use this minimal `fetchLater()` polyfill, implementing the API as closely as possible in unsupported browsers.

The notable difference is that the polyfill uses `visibilitychange` to detect leaving, not native unload handling. This is an internal detail: your code need not listen for `visibilitychange` or other page lifecycle events. Call `fetchLater()` and the polyfill handles delivery.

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
