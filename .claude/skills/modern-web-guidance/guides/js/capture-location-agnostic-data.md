# Capturing Location-Agnostic Data and Partial Dates with Temporal
Recording chronological data identical in every viewer location—birthdates, daily alarms, card expirations, monthly billing cycles—was error-prone with legacy `Date`. `Date` is specific instant displayed in viewer's local time zone, so saving `"1990-01-01"` can show `"1989-12-31"` west of UTC. Partial dates (month-only card expiry) force placeholder days cause overflow bugs. `Temporal` API gives location-agnostic "Plain" types: No time zone offset; exact calendar dates and wall-clock times as read from calendar/clock:
| Type | What It Models | Typical Use Cases |
|---|---|---|
| `Temporal.PlainDate` | Full calendar date (`year`, `month`, `day`) | Birthdates, event dates, subscription billing dates |
| `Temporal.PlainTime` | Wall-clock time (`hour`, `minute`, `second`, ...) | Daily alarms (9:00 AM wherever user is), store hours |
| `Temporal.PlainDateTime` | Calendar date + wall-clock time without a time zone | Floating local schedules, combining a `PlainDate` and `PlainTime` before attaching a zone |
| `Temporal.PlainMonthDay` | Month and day without a year | Recurring annual birthdays, anniversaries, fixed holidays |
| `Temporal.PlainYearMonth` | Year and month without a day | Credit card expirations (`2027-12`), monthly billing periods |
## How to Implement
1. Choose narrowest `Temporal.Plain*` type for data:
- Use `Temporal.PlainDate.from()` for full calendar dates and `Temporal.PlainTime.from()` for wall-clock times.
- Use `Temporal.PlainDateTime.from()`/`plainDate.toPlainDateTime(plainTime)` to combine calendar date and wall-clock time without time zone.
- Use `Temporal.PlainMonthDay.from()` for annual dates without year; call `.toPlainDate({ year })` before date arithmetic.
- Use `Temporal.PlainYearMonth.from()` for year-month values so arbitrary day numbers never enter calculations.
2. Note `calendar` parameter when constructing Plain types: ISO 8601 (`'iso8601'`) is default when parsing ISO strings/constructing with `PlainDate.from({ year, month, day })`. For `PlainMonthDay`/`PlainYearMonth` property bags/non-ISO calendars, pass `calendar` explicitly (e.g. `{ month: 10, day: 31, calendar: 'iso8601' }`).
3. Use `.add()` with `overflow` options for recurring calendar intervals: `plainDate.add({ months: 1 })` defaults to `{ overflow: 'constrain' }`, clamping month-end (Jan 31 to Feb 28/29). Use `{ overflow: 'reject' }` to throw `RangeError` on invalid target dates not clamping.
### Example: Full Dates, Wall-Clock Times, and `PlainDateTime`

```javascript
// 1. Parse a calendar date and a wall-clock time from input strings
const birthdate = Temporal.PlainDate.from('1990-01-01');
const reminderTime = Temporal.PlainTime.from('09:00');

// Combine into a location-agnostic PlainDateTime without string interpolation
const localAppointment = birthdate.toPlainDateTime(reminderTime);

// 2. Display without time zone conversion; outputs the same date in any time zone
console.log(birthdate.toLocaleString('en-GB'));
console.log(localAppointment.toString()); // "1990-01-01T09:00:00"

// 3. Read calendar fields directly from the Plain type. A PlainDate already *is*
// a calendar date, so there is no need for the formatToParts() workaround that
// legacy Date code uses to recover year/month/day from an instant.
const { year, month, day } = birthdate;
```
### Example: Partial Dates (`PlainMonthDay` and `PlainYearMonth`)

```javascript
// Annual recurring event (no year component)
// Include explicit calendar when constructing from an object
const annualHoliday = Temporal.PlainMonthDay.from({
  month: 10,
  day: 31,
  calendar: 'iso8601',
});

const today = Temporal.Now.plainDateISO();
const isToday = annualHoliday.equals(today.toPlainMonthDay());

// Convert PlainMonthDay to a PlainDate with a specific year before doing arithmetic,
// because month lengths (such as February) depend on whether the year is a leap year.
const occurrenceThisYear = annualHoliday.toPlainDate({ year: today.year });

// Monthly expiration (no day component, preventing day-of-month overflow bugs)
const cardExpiry = Temporal.PlainYearMonth.from({
  year: 2027,
  month: 12,
  calendar: 'iso8601',
});
const currentMonth = today.toPlainYearMonth();
const isExpired = Temporal.PlainYearMonth.compare(cardExpiry, currentMonth) < 0;
```
### Example: Recurring Monthly Intervals (`overflow: 'constrain'` vs `'reject'`)

```javascript
const billingStart = Temporal.PlainDate.from('2024-01-31');

// Default overflow: 'constrain' clamps Jan 31 + 1 month to the last valid day of February
const nextBilling = billingStart.add({ months: 1 }, { overflow: 'constrain' });
console.log(nextBilling.toString()); // "2024-02-29" (2024 is a leap year)

// Use overflow: 'reject' to throw a RangeError when the target day does not exist
try {
  billingStart.add({ months: 1 }, { overflow: 'reject' });
} catch (err) {
  // RangeError: day 31 does not exist in February
}
```
### Example: Interoperating with Legacy `Date`
Legacy `Date` is instant, not calendar date. Storing `"1990-01-01"` as `Date` forces some instant (usually midnight UTC); reading it west of UTC yields `"31/12/1989"`. If library/API needs `Date`, convert through `Temporal.Instant`, not hand-built ISO strings:
```javascript
// PlainDate -> Date: attach a time zone (time of day defaults to the start of
// that day) to get an Instant, then hand the epoch milliseconds to Date.
// 'UTC' is a deliberate choice and must be documented; any zone would do,
// but the stored instant depends on it.
const instant = birthdate.toZonedDateTime('UTC').toInstant();
const legacyDate = new Date(instant.epochMilliseconds);

// Date -> PlainDate: go back through Instant (legacyDate.toTemporalInstant()
// is equivalent), then project into an explicit time zone. The result depends
// on the zone, which is exactly the drift risk.
const viewedDate = Temporal.Instant.fromEpochMilliseconds(legacyDate.getTime())
  .toZonedDateTimeISO('America/New_York')
  .toPlainDate();

// Compare Plain types with .equals() (or Temporal.PlainDate.compare), not strings.
console.log(viewedDate.equals(birthdate)); // false: the calendar date drifted to 1989-12-31
```
## Strategic Implementation & Best Practices
- DO use `Temporal.PlainDate` for full calendar dates, `Temporal.PlainTime` for wall-clock times, `Temporal.PlainDateTime` for local date-time without zone, `Temporal.PlainMonthDay` for recurring annual dates, `Temporal.PlainYearMonth` for year-month expirations/billing.
- DO NOT do arithmetic on `Temporal.PlainMonthDay`; convert to `Temporal.PlainDate` via `.toPlainDate({ year })` first, because month lengths vary by year.
- DO use `.add()` on `Temporal.PlainDate` for recurring intervals: `overflow: 'constrain'` (default) clamps month-end; `overflow: 'reject'` throws `RangeError` on nonexistent dates.
- DO specify `calendar` (e.g. `calendar: 'iso8601'`) for `PlainMonthDay`/non-ISO Plain types built from objects.
- DO NOT use Plain types for specific physical-time instant. Use `Temporal.Instant`/`Temporal.ZonedDateTime` for logs, event timestamps, cross-timezone scheduling.
- DO NOT build `Date` from hand-built ISO strings (like `` `${date}T00:00:00Z` ``). Produce `Date` from `epochMilliseconds` of `Temporal.Instant`/`Temporal.ZonedDateTime`; read back with `Temporal.Instant.fromEpochMilliseconds(date.getTime())`/`date.toTemporalInstant()`. Then time zone assumption is explicit.
- DO NOT use `Intl.DateTimeFormat.prototype.formatToParts()` to extract/compare year, month, day. Read `.year`, `.month`, and `.day` directly from Plain type and compare with `.equals()`.
- DO identify time zones by IANA name (e.g. `America/New_York`), never fixed UTC offset. Offsets change with daylight saving time and legislation; labels like `"UTC-5"` become wrong part of year.
- DO remember `Temporal` objects are immutable. `.add()`, `.subtract()`, and `.with()` return new instance with new reference, not mutating original, so they are safe in reactive UI state.
## Fallback Strategy
### Fallbacks & browser support for Temporal
Temporal: Limited availability. Support: Chrome 144 (Jan 2026), Edge 144 (Jan 2026), and Firefox 139 (May 2025). No support: Safari. For browsers without native `Temporal`, feature-detect and dynamically load `temporal-polyfill` (~15 KB min+gz). Importing `temporal-polyfill` doesn't auto-assign `Temporal` to global scope. Assign it explicitly if code relies on `globalThis.Temporal`.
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
