# Deprioritize background fetches

Simultaneous network requests often compete for bandwidth. Deprioritize non-critical data (analytics, logging, background sync) so user-initiated or critical fetches finish faster.

## How to implement

1. **Identify background requests**: Find `fetch()` calls for non-essential data that does not affect immediate UX.
2. **Apply fetch priority**: Add `priority: 'low'` to the `fetch()` initialization object.

## Example code

```javascript
// Use high priority (default) for critical UI updates
const criticalData = await fetch('/api/data');

// Explicitly deprioritize background analytics
fetch('/api/analytics', {
  method: 'POST',
  body: JSON.stringify(eventData),
  // Lower the priority to prevent network contention
  priority: 'low'
});
```

## Best practices

- **DO** use `priority: 'low'` for analytics, beacons, or telemetry not required for the current view.
- **DO** use `priority: 'low'` for prefetching data the user *might* need later, so it does not slow what they need *now*.
- **DO NOT** use `priority: 'low'` for UX-critical fetches.
- **DO NOT** use the deprecated `importance` key. The correct key is `priority`.

## Fallback strategy

Baseline status for Fetch priority: Newly available since 2024-10-29.
Supported: Chrome 103 (Jun 2022), Edge 103 (Jun 2022), Firefox 132 (Oct 2024), Safari 17.2 (Dec 2023).

`priority` in the Fetch API is a progressive enhancement. Browsers without support ignore it and use default request priority. Basic usage needs no feature detection or fallback.
