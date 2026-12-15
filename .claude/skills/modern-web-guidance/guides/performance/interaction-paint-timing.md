# Measure interaction and soft-navigation paint timing

Standard paint and responsiveness metrics leave a measurement gap after initial page load:

- **`LargestContentfulPaint` (`largest-contentful-paint`)** measures only initial ("hard") document load and stops emitting entries at first user interaction.
- **`PerformanceEventTiming` and `event` / Interaction to Next Paint (INP)** measure input responsiveness up to the *very next frame* (e.g. button active state, loading spinner). They do not track later asynchronous paints, such as content after `fetch()` resolves or an SPA route transition completes.
- Observing SPA route changes outside framework code is difficult. URL updates alone over-report changes not linked to route changes (e.g. anchor changes, multiple "redirects" for one route change).

The `InteractionContentfulPaint` (`interaction-contentful-paint`) and `PerformanceSoftNavigation` (`soft-navigation`) entries fill this gap, propagating interaction causality across asynchronous tasks (`fetch`, `await`, `setTimeout`) to attribute contentful paints and Single-Page Application (SPA) route transitions to the triggering interaction.

## How to implement

### 1. Observe contentful paints triggered by interactions

Use a `PerformanceObserver` with `type: 'interaction-contentful-paint'` and `buffered: true` to observe progressively larger contentful paints from any user interaction.

Each `InteractionContentfulPaint` entry provides:
- `interactionId`: Initiating interaction identifier, matching `PerformanceEventTiming.interactionId` and `PerformanceSoftNavigation.interactionId`.
- `startTime`: The interaction start timestamp, relative to the initial hard navigation time origin.
- `paintTime` and `presentationTime`: When rendering ended and painted pixels appeared on screen.
- `duration`: Elapsed time from interaction start to paint presentation (`presentationTime - startTime`).
- `largestContentfulPaint`: Snapshot `LargestContentfulPaint` object with details of the largest painted element for that interaction so far (`element`, `size`, `url`, `id`, `renderTime`, `loadTime`).

```javascript
/**
 * Observes contentful paints caused by user interactions and invokes a callback
 * whenever an interaction produces a larger contentful paint.
 *
 * @param {(entry: PerformanceEntry) => void} onInteractionPaint
 */
export function observeInteractionPaints(onInteractionPaint) {
  // Feature-detect support before calling observe() so unsupported browsers
  // do not throw or log console warnings.
  if (
    typeof PerformanceObserver === 'undefined' ||
    !PerformanceObserver.supportedEntryTypes?.includes('interaction-contentful-paint')
  ) {
    return null;
  }

  const observer = new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      // entry.duration is already calculated as (entry.presentationTime - entry.startTime),
      // giving the total time from the user interaction to this contentful paint.
      onInteractionPaint(entry);
    }
  });

  // MANDATORY: Pass buffered: true to capture interaction paints that occurred
  // before this observer was registered.
  observer.observe({ type: 'interaction-contentful-paint', buffered: true });
  return observer;
}
```

### 2. Measure Largest Contentful Paint (LCP) for SPA soft navigations

The browser emits a soft navigation when a trusted user interaction causes both visible URL change and contentful paint. For each soft navigation LCP:

1. Observe `'soft-navigation'` and `'interaction-contentful-paint'` entries with `buffered: true`.
2. **MANDATORY:** On `'soft-navigation'`, seed the initial LCP candidate with `softNavEntry.getLargestInteractionContentfulPaint()`. Content painted *before* URL update (e.g. rendering a view then calling `history.pushState()`) emits early `interaction-contentful-paint` entries before the `soft-navigation` entry, still carrying the *previous* `navigationId`.
3. **MANDATORY:** Correlate later `'interaction-contentful-paint'` entries to the active soft navigation via `entry.interactionId === softNavEntry.interactionId`, **NOT** `entry.navigationId`. This includes pre-URL-update paints and excludes later unrelated interactions on the new route.

```javascript
/**
 * Tracks FCP and LCP for each client-side soft navigation and reports finalized
 * route metrics when the user navigates to a new route or hides the page.
 *
 * @param {(report: {
 *   url: string,
 *   navigationId: number,
 *   interactionId: number,
 *   fcpDuration: number,
 *   lcpDuration: number | null,
 *   lcpElement: Element | null,
 *   lcpSize: number | null
 * }) => void} onSoftNavReport
 */
export function trackSoftNavigationLCP(onSoftNavReport) {
  const supported =
    typeof PerformanceObserver !== 'undefined' &&
    PerformanceObserver.supportedEntryTypes?.includes('soft-navigation') &&
    PerformanceObserver.supportedEntryTypes?.includes('interaction-contentful-paint');

  if (!supported) {
    return null;
  }

  let activeSoftNav = null;
  let activeLcpEntry = null;

  function finalizeCurrentSoftNav() {
    if (!activeSoftNav) return;

    onSoftNavReport({
      // activeSoftNav.name holds the destination URL of the soft navigation.
      url: activeSoftNav.name,
      navigationId: activeSoftNav.navigationId,
      interactionId: activeSoftNav.interactionId,
      // activeSoftNav.duration is (activeSoftNav.presentationTime - activeSoftNav.startTime),
      // which represents First Contentful Paint (FCP) relative to interaction start.
      fcpDuration: activeSoftNav.duration,
      // activeLcpEntry.duration is (activeLcpEntry.presentationTime - activeSoftNav.startTime),
      // representing the soft navigation's LCP duration relative to interaction start.
      lcpDuration: activeLcpEntry ? activeLcpEntry.duration : null,
      lcpElement: activeLcpEntry?.largestContentfulPaint?.element ?? null,
      lcpSize: activeLcpEntry?.largestContentfulPaint?.size ?? null,
    });

    activeSoftNav = null;
    activeLcpEntry = null;
  }

  const softNavObserver = new PerformanceObserver((list) => {
    for (const softNavEntry of list.getEntries()) {
      // Finalize the previous route's metrics before resetting state for the new route.
      finalizeCurrentSoftNav();

      activeSoftNav = softNavEntry;
      // MANDATORY: Seed the LCP candidate with getLargestInteractionContentfulPaint()
      // to capture any attributed contentful paints that occurred before the URL updated.
      activeLcpEntry = softNavEntry.getLargestInteractionContentfulPaint();
    }
  });

  const icpObserver = new PerformanceObserver((list) => {
    for (const icpEntry of list.getEntries()) {
      // MANDATORY: Match by interactionId (not navigationId) so only paints caused
      // by the soft navigation's initiating interaction update the route's LCP.
      if (activeSoftNav && icpEntry.interactionId === activeSoftNav.interactionId) {
        activeLcpEntry = icpEntry;
      }
    }
  });

  softNavObserver.observe({ type: 'soft-navigation', buffered: true });
  icpObserver.observe({ type: 'interaction-contentful-paint', buffered: true });

  // Finalize the active route's LCP when the page is backgrounded or unloaded.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      finalizeCurrentSoftNav();
    }
  });

  return { softNavObserver, icpObserver, finalizeCurrentSoftNav };
}
```

### 3. Measure Core Web Vitals across soft navigations with `web-vitals`

To report standard Core Web Vitals (LCP, CLS, INP) across hard and soft navigations to analytics, use `web-vitals` (v6.0.0+) with `{ reportSoftNavs: true }` instead of manually slicing each metric timeline.

```javascript
import { onLCP, onFCP, onCLS, onINP } from 'web-vitals';

function sendToAnalytics(metric) {
  // Example-only endpoint; replace with your real telemetry URL.
  navigator.sendBeacon(
    '/analytics',
    JSON.stringify({
      name: metric.name,
      value: metric.value,
      navigationType: metric.navigationType,
      navigationURL: metric.navigationURL,
    }),
  );
}

// Pass { reportSoftNavs: true } to report metrics per soft navigation in addition
// to the initial hard navigation.
onLCP(sendToAnalytics, { reportSoftNavs: true });
onFCP(sendToAnalytics, { reportSoftNavs: true });
onCLS(sendToAnalytics, { reportSoftNavs: true });
onINP(sendToAnalytics, { reportSoftNavs: true });
```

## Best practices

- **DO** feature-detect `'interaction-contentful-paint'` and `'soft-navigation'` with `PerformanceObserver.supportedEntryTypes?.includes(...)` before `observer.observe()`.
- **DO** pass `{ buffered: true }` for `'interaction-contentful-paint'` and `'soft-navigation'` so early entries are not missed if analytics initializes asynchronously.
- **DO** call `softNavEntry.getLargestInteractionContentfulPaint()` on a new `soft-navigation` entry so pre-URL-update paints count in LCP.
- **DO** match `interaction-contentful-paint` entries to a soft navigation with `interactionId`, not `navigationId`.
- **DO** use `entry.duration` (or `entry.presentationTime - entry.startTime`) for interaction paint latency, not `entry.presentationTime`. All `PerformanceEntry` timestamps use the initial hard page load time origin, not soft navigation start.
- **DO NOT** rely on `performance.getEntriesByType('soft-navigation')` for long-lived SPAs; the browser buffer holds only the first 50 soft navigation entries.

## Fallback strategies

Browser support for Interaction contentful paint performance entries: Limited availability.
Supported by: Chrome 151 (Jul 2026) and Edge 151 (Jul 2026).
Unsupported in: Firefox and Safari.

Browser support for Soft navigation performance entries: Limited availability.
Supported by: Chrome 151 (Jul 2026) and Edge 151 (Jul 2026).
Unsupported in: Firefox and Safari.

If your Baseline target includes browsers lacking `InteractionContentfulPaint` or `PerformanceSoftNavigation`, treat these APIs as progressive enhancement for Real User Monitoring (RUM):

1. **Feature detection and graceful degradation:** Guard observer registration with `PerformanceObserver.supportedEntryTypes?.includes('interaction-contentful-paint')` and `...includes('soft-navigation')`. In unsupported browsers, skip registration so the app runs without errors.
2. **Keep standard hard-navigation observers active:** Observe `'largest-contentful-paint'`, `'event'`, and `'layout-shift'` in all browsers. `LargestContentfulPaint` finalizes on first interaction regardless of soft-navigation support; soft-navigation measurement does not alter it.
