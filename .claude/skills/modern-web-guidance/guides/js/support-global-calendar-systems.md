# Supporting Global Calendar Systems with Temporal

Legacy JavaScript `Date` uses a proleptic Gregorian calendar, making apps for other calendar systems hard: Islamic (lunar), Hebrew (lunisolar), Chinese (lunisolar). Developers previously needed complex libraries or manual calculations.

The `Temporal` API gives first-class support for multiple calendar systems. Calendar identifiers on date objects let Temporal handle arithmetic and formatting for different cultural contexts natively.

## How to Implement

To support global calendar systems with Temporal:

1. **Associate a Calendar (Mandatory):** When creating or converting a Temporal object (like `Temporal.PlainDate`), specify the calendar with `withCalendar()` for calendar-sensitive operations.
2. **Use Stable Identifiers (Mandatory for Lunisolar Calendars):** Use `monthCode`, not the numeric `month` index, to identify specific months across years in lunisolar calendars. Use only for calendars with leap months, such as Hebrew and Chinese.
3. **Respect Calendar Invariants (Mandatory):** When iterating months or days, do not assume fixed values (like 12 months or 31 days). Use `monthsInYear` and `daysInMonth` so code works across all calendars.
4. **Use Calendar-Aware Comparisons (Mandatory):** Compare dates in a specific calendar with `Temporal.PlainDate.compare()`, not manual year/month/day checks; it handles chronological ordering within calendar rules.

## Example Code: Converting and Iterating Calendars

```javascript
// 1. Helper to check calendar support
function isCalendarSupported(calendarId) {
  try {
    return Intl.supportedValuesOf('calendar').includes(calendarId);
  } catch {
    // Fallback for environments where supportedValuesOf is not available
    return false;
  }
}

// 2. Get current date in default ISO 8601 calendar
const isoDate = Temporal.Now.plainDateISO();

// 3. Convert to Hebrew calendar if supported
const calendarId = 'hebrew';
const targetDate = isCalendarSupported(calendarId) 
  ? isoDate.withCalendar(calendarId)
  : isoDate; // Fallback to ISO if not supported

if (targetDate.calendarId !== calendarId) {
  console.warn(`Calendar ${calendarId} not supported; falling back to ISO 8601`);
}

// 4. Log properties specific to the calendar
console.log(`Calendar: ${targetDate.calendarId}`);
console.log(`Year: ${targetDate.year}`);
console.log(`Month Code: ${targetDate.monthCode}`); // Stable across leap years

// 5. Safely iterate through months in the current year
for (let m = 1; m <= targetDate.monthsInYear; m++) {
  console.log(`Month ${m} has ${targetDate.with({ month: m }).daysInMonth} days.`);
}

// 6. Compare dates within the same calendar
const today = Temporal.Now.plainDateISO().withCalendar(targetDate.calendarId);
const comparison = Temporal.PlainDate.compare(targetDate, today);
const relative = comparison < 0 ? 'Past' : comparison > 0 ? 'Future' : 'Today';
console.log(`Timeline: ${relative}`);

// 7. Format for display using toLocaleString (including era for era-based calendars like 'japanese')
const localizedDisplay = targetDate.toLocaleString(`en-u-ca-${targetDate.calendarId}`, {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  era: 'long'
});
```

## Strategic Implementation & Best Practices

- **DO** use `monthsInYear` as the upper bound when looping months, not an assumed 12.
- **DO** use `monthCode` to identify specific months in calendars with leap months (e.g., Hebrew or Chinese), regardless of year.
- **DO NOT** assume `date.month === 12` is the last month. Use `date.month === date.monthsInYear`.
- **DO NOT** assume `inLeapYear === true` means only one extra day. Lunisolar calendars may add a full leap month.
- **DO** use `Temporal.PlainDate.compare()` to compare two dates in a calendar system, not manual Year/Month/Day comparisons.
- **DO** use `toLocaleString()` to format dates for users, not manual string concatenation.
- **DO** verify environment support with `Intl.supportedValuesOf('calendar')` before creating calendar-specific Temporal objects.
- **DO** know that some calendars (e.g. Islamic variants) may use visual observation, not fixed calculations. `Temporal` follows the environment `Intl` implementation, usually calculated approximations. For critical cultural/religious dates, verify with domain experts or specialized libraries.
- **DO** account for era names in era-based calendars (e.g. Japanese, Buddhist) with `toLocaleString()`.

## Fallback Strategy

### Fallbacks & browser support for Temporal

Support for Temporal: Limited availability.
Supported: Chrome 144 (Jan 2026), Edge 144 (Jan 2026), Firefox 139 (May 2025).
Unsupported: Safari.

For browsers without native `Temporal`, use feature detection and dynamically load `temporal-polyfill` (~15 KB min+gz).

Importing `temporal-polyfill` does not automatically assign `Temporal` globally. Assign it explicitly if code relies on `globalThis.Temporal`.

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
