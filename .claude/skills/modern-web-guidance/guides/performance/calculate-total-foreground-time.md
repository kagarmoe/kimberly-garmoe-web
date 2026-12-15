# Calculate total foreground time

Calculate the total time a user spends actively viewing a page. Traditional metrics like time-on-page often include background time; the `VisibilityStateEntry` API measures only "foreground time," a better engagement metric.

## Implementing foreground time calculation

The `PerformanceTimeline` API exposes visibility state changes as performance entries. Instead of reacting to `visibilitychange` events and manually accumulating time, query the full visibility history at any time.

MANDATORY: Query the `visibility-state` performance entries to calculate true foreground time.

```javascript
/**
 * Calculates total time the page was in the visible state.
 *
 * @returns {number} Total foreground time in milliseconds.
 */
function getTotalForegroundTime() {
  // MANDATORY: Query the visibility-state entries from the performance timeline.
  const entries = performance.getEntriesByType('visibility-state');

  // Fallback: If the browser does not support VisibilityStateEntry,
  // the API will gracefully return an empty array.
  if (entries.length === 0) {
    // Return total time since navigation start as a fallback.
    return performance.now();
  }

  let totalForegroundTime = 0;

  for (let i = 0; i < entries.length; i++) {
    // Only calculate duration for periods where the state was 'visible'
    if (entries[i].name === 'visible') {
      const start = entries[i].startTime;

      // The end time is the start time of the next state change,
      // or the current time if this is the final entry.
      const end = i + 1 < entries.length
          ? entries[i + 1].startTime
          : performance.now();

      totalForegroundTime += (end - start);
    }
  }

  return totalForegroundTime;
}
```

## Fallbacks & browser support

Browser support for Page visibility state performance entries: Limited availability.
Supported by: Chrome 115 (Jul 2023) and Edge 115 (Jul 2023).
Unsupported in: Firefox and Safari.

`VisibilityStateEntry` is a modern Performance Timeline addition with limited support.

Because `performance.getEntriesByType('visibility-state')` returns an empty array in unsupported browsers, feature detection is built into the flow. Always check whether entries are returned first.

If unsupported, the recommended fallback returns `performance.now()`: total time since navigation, a reasonable upper bound when visibility history is unavailable.

```javascript
const entries = performance.getEntriesByType('visibility-state');

// If the array is empty, the API is likely unsupported.
if (entries.length === 0) {
  // Fallback: Return total time since page load.
  return performance.now();
}
```
