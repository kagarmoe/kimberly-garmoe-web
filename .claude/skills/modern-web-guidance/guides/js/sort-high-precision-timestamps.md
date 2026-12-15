# Sorting High-Precision Timestamps with Temporal.Instant

Log viewers, audit timelines, and telemetry UIs ingest ISO 8601 timestamps recorded with microsecond or nanosecond precision by a server, database, or native clock (e.g., `2026-04-01T12:00:00.000123456Z`). Legacy `Date` stores only milliseconds: `new Date()` or `Date.parse()` silently truncates sub-millisecond digits, so distinct events within one millisecond collide and sort unstably.

`Temporal.Instant` represents an exact UTC point with nanosecond precision and no time zone. `Temporal.Instant.from()` preserves full nanosecond values of pre-recorded timestamps, `Temporal.Instant.compare()` sorts deterministically, and intervals are exact `Temporal.Duration` values. Browsers deliberately clamp `Temporal.Now.instant()` to millisecond or microsecond resolution for Spectre timing-attack mitigation. Use `Temporal.Instant.from()` for nanosecond timestamps from external clocks and `performance.now()` for local sub-millisecond client intervals.

## How to Implement

To parse, sort, and measure intervals:

1. Parse recorded timestamps as `Temporal.Instant`: Use `Temporal.Instant.from(isoString)` on the server, database, or log line timestamp. Keep the recorded timestamp; don't replace it with `Temporal.Now.instant()` in the browser.
2. Sort events chronologically: Pass `Temporal.Instant.compare(a, b)` as comparator to `Array.prototype.sort()` or `Array.prototype.toSorted()`. It compares the full nanosecond value, preserving sub-millisecond order.
3. Calculate intervals: Use `instant.since(previousInstant)` for a `Temporal.Duration` between consecutive events. Use `a.equals(b)` to detect identical timestamps.
4. Display intervals with `toLocaleString()`: Format `Temporal.Duration` with `duration.toLocaleString()`, which delegates to `Intl.DurationFormat`. Don't convert to a single nanosecond `Number` for display.
5. Serialize for transmission: Use `Temporal.Instant.prototype.toString()` for a standard ISO 8601 string (always UTC with `Z` suffix).

## Example Code: Sorting High-Precision Timestamps

```javascript
// Events received with nanosecond-precision ISO 8601 timestamps.
const rawEvents = [
  { nodeId: 'api-2', eventType: 'db.query', ts: '2026-04-01T12:00:00.000123456Z' },
  { nodeId: 'api-1', eventType: 'request.start', ts: '2026-04-01T12:00:00.000120000Z' },
  { nodeId: 'api-2', eventType: 'request.end', ts: '2026-04-01T12:00:00.000987654Z' },
];

// 1. Parse recorded timestamps as Temporal.Instant (never `new Date(ts)`,
// which drops everything below the millisecond).
const events = rawEvents.map(evt => ({
  ...evt,
  timestamp: Temporal.Instant.from(evt.ts),
}));

// 2. Sort chronologically with the static compare() method
function sequenceEvents(items) {
  // Instant.compare returns -1, 0, or 1, which is what sort() expects.
  return [...items].sort((a, b) => Temporal.Instant.compare(a.timestamp, b.timestamp));
}

// 3. Calculate and display the interval between consecutive events
function analyzeTrace(sortedEvents) {
  for (let i = 1; i < sortedEvents.length; i++) {
    const prev = sortedEvents[i - 1];
    const curr = sortedEvents[i];

    // since() returns a Temporal.Duration that retains nanosecond precision.
    const gap = curr.timestamp.since(prev.timestamp);

    // 4. toLocaleString() formats the duration for people (e.g., "3μs 456ns").
    // Avoid gap.total('nanoseconds'): spans over ~104 days exceed Number.MAX_SAFE_INTEGER.
    // 'en-US' is used here for deterministic output; pass undefined to use the user's locale.
    console.log(`${prev.eventType} → ${curr.eventType}: ${gap.toLocaleString('en-US', { style: 'narrow' })}`);
  }
}

analyzeTrace(sequenceEvents(events));
```

## Strategic Implementation & Best Practices

- DO use `Temporal.Instant.from()` for high-precision timestamps recorded against one clock (server, database, or log pipeline) that you order or difference; unlike `Temporal.PlainDateTime`, `Temporal.Instant` is an unambiguous universal timeline point.
- DO keep the source timestamp. Browsers clamp `Temporal.Now.instant()` to millisecond/microsecond precision for Spectre timing-attack and fingerprinting mitigation. Use `performance.now()` / `performance.mark()` for local sub-millisecond client intervals, and `Temporal.Instant.from()` for nanosecond timestamps from server or native clocks.
- DO use `Temporal.Instant.compare()` for sorting and `a.equals(b)` for equality; don't check `Temporal.Instant.compare(a, b) === 0` or compare `.toString()` output.
- DO NOT parse high-precision timestamps with `new Date()` or `Date.parse()` for ordering; they truncate to milliseconds and cause collisions.
- DO NOT collapse an interval to one number for display. `duration.total('nanoseconds')` returns a `Number` exceeding `Number.MAX_SAFE_INTEGER` beyond ~104 days, silently losing precision. Subtracting `epochNanoseconds` (a `BigInt`) is exact but discards unit structure; keep `Temporal.Duration` and format with `.toLocaleString()`.
- DO convert an `Instant` to `Temporal.ZonedDateTime` with `instant.toZonedDateTimeISO(timeZone)` to display an event's localized wall-clock time.

## Fallback Strategy

### Fallbacks & browser support for Temporal

Temporal: Limited availability.
Supported by: Chrome 144 (Jan 2026), Edge 144 (Jan 2026), and Firefox 139 (May 2025).
Unsupported in: Safari.

For browsers without native `Temporal`, feature-detect and dynamically load `temporal-polyfill` (~15 KB min+gz).

Importing `temporal-polyfill` doesn't automatically assign `Temporal` to global scope. Assign it explicitly if your code relies on `globalThis.Temporal`.

```javascript
// Check if Temporal is supported natively
(async () => {
  if (typeof Temporal === 'undefined') {
    // Load the polyfill conditionally
    const module = await import('https://esm.sh/temporal-polyfill');
    globalThis.Temporal = module.Temporal;
    // Extend Date.prototype if needed
    Date.prototype.toTemporalInstant = module.toTemporalInstant;
  }
  initializeApp();
})();
```
