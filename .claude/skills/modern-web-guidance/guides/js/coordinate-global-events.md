# Coordinating Global Events with Temporal

Scheduling across time zones is hard with legacy `Date`, especially around Daylight Saving Time (DST) transitions when hours skip or repeat.

`Temporal.ZonedDateTime` represents a date and time in a specific time zone, handling DST transitions automatically and predictably.

## How to Implement

To coordinate global events and handle DST conflicts:

1. **MANDATORY:** **Create a ZonedDateTime**: Use `Temporal.ZonedDateTime.from()` for a time-zone-aware date-time object.
2. **MANDATORY:** **Handle Ambiguity**: Use `disambiguation` to control behavior when a time is ambiguous or nonexistent (e.g., during clock changes).
3. **MANDATORY:** **Convert Time Zones**: Use `.withTimeZone()` for the equivalent time elsewhere.

### Example: Scheduling and Conflict Detection

```javascript
// 1. Define the event time and target time zone
const date = "2025-03-09";
const time = "02:30"; // This time is skipped in New York during Spring Forward
const timeZone = "America/New_York";
const inputStr = `${date}T${time}[${timeZone}]`;

// 2. Detect conflicts using 'reject'
let hasConflict = false;
try {
  // 'reject' throws RangeError if the time is ambiguous or does not exist
  Temporal.ZonedDateTime.from(inputStr, { disambiguation: 'reject' });
} catch (e) {
  if (e instanceof RangeError) {
    hasConflict = true;
    console.log("This time falls in a DST transition gap or overlap.");
  }
}

// 3. Resolve the time safely using 'compatible' (default)
// 'compatible' will resolve to a valid time even if skipped or repeated
const hostTime = Temporal.ZonedDateTime.from(inputStr, { disambiguation: 'compatible' });
console.log(`Resolved time: ${hostTime.toString()}`);

// 4. Convert to another time zone (e.g., Tokyo)
const tokyoTime = hostTime.withTimeZone("Asia/Tokyo");
// Use toLocaleString() for user-facing display instead of manual hour/minute padding
console.log(`Tokyo time: ${tokyoTime.toLocaleString('en-US', { hour: 'numeric', minute: '2-digit' })}`);
```

## Strategic Implementation & Best Practices

-   **DO** use `Temporal.ZonedDateTime` for events bound to a location (e.g. a city meeting).
-   **DO** use `disambiguation: 'reject'` to detect and warn about DST-transition scheduling conflicts.
-   **DO** use `disambiguation: 'compatible'` (default) to pick a sensible time automatically on conflicts.
-   **DO NOT** use `Temporal.PlainDateTime` for global events: no time zone info, cannot account for DST changes.
-   **DO** use `.withTimeZone()` for equivalent times elsewhere without mutating the original (Temporal objects are immutable).
-   **DO** use native `.toLocaleString()` (e.g. `{ hour: 'numeric', minute: '2-digit' }`) for user-facing times, not manual calculation/padding.

## Fallback Strategy

### Fallbacks & browser support for Temporal

Support for Temporal: Limited availability.
Supported: Chrome 144 (Jan 2026), Edge 144 (Jan 2026), Firefox 139 (May 2025).
Unsupported: Safari.

For browsers without native `Temporal`, feature-detect and dynamically load `temporal-polyfill` (~15 KB min+gz).

Importing `temporal-polyfill` does not assign `Temporal` globally; assign it explicitly if code relies on `globalThis.Temporal`.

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
