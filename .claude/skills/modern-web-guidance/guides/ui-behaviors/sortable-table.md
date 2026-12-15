# Sortable Table

Let users sort a data table by clicking column headers. Start with a complete semantic `<table>` readable without JavaScript, then enhance it.

Covers header controls, sort state, sorting logic, and DOM reordering. To preserve row state during moves, see `move-dom-element-without-losing-state` (via `npx -y modern-web-guidance@latest retrieve "move-dom-element-without-losing-state"`). For narrow-screen patterns, see `responsive-table` (via `npx -y modern-web-guidance@latest retrieve "responsive-table"`).

To sort lists/card grids, see `dynamic-sort` (via `npx -y modern-web-guidance@latest retrieve "dynamic-sort"`).

## Header markup

* **MANDATORY:** Put `<button type="button">` inside each sortable `<th scope="col">`. Do not make `<th>` clickable; no `<a>` or `role="button"`.
* Set `aria-sort="ascending"` or `"descending"` only on the sorted `<th>`; remove from others. Do not set `aria-sort="none"` or put `aria-sort` on the button.
* Set `aria-description="Sortable"` on sort buttons to explain purpose without affecting screen reader column name announcements.
* Leave non-sortable columns as plain `<th>` text, no button. Match padding, alignment, and weight to sortable headers; drop cell padding only on `th:has(> button)` (the button supplies it).
* Keep `<caption>` as accessible name. Keep data rows in `<tbody>` so sorting reorders body rows only, never `<thead>`.
* Use a decorative sort icon (`aria-hidden="true"`, `currentColor`, see `icons` (via `npx -y modern-web-guidance@latest retrieve "icons"`)), styled from `th[aria-sort]` in CSS, not classes or JS. It is visual only; always convey sort state with `aria-sort` on `<th>`.
* Give the button a minimum 24px target and a `:focus-visible` outline. Make it fill the cell.

## Wire buttons with invoker commands

Point `commandfor` at the table with custom `--sort` command (custom commands start with `--`). Use one table `command` listener, not a click listener per button. `event.source` is the activated button.

```html
<th scope="col" data-type="number">
  <button type="button" commandfor="planets" command="--sort">
    Moons
  </button>
</th>
```

```javascript
table.addEventListener('command', (event) => {
  if (event.command === '--sort') sortBy(event.source);
});

// `button` is the header button that was activated.
function sortBy(button) {
  const th = button.closest('th');
  const direction = th.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending';

  for (const header of table.tHead.rows[0].cells) header.removeAttribute('aria-sort');
  th.setAttribute('aria-sort', direction);

  const rows = sortRows([...tbody.rows], th.cellIndex, th.dataset.type, direction);
  reorderWithTransition(rows);
  // One message per sort; the status element must already be in the DOM.
  status.textContent = `Sorted by ${button.textContent.trim()}, ${direction}, ${rows.length} rows`;
}
```

* First activation sorts ascending. Each repeat toggles direction. Switching columns starts ascending again.
* Keep focus on the activated header button.

## Compare values correctly

* Compare text with `Intl.Collator` (`numeric: true, sensitivity: 'base'`), not `<` or `localeCompare` in a loop.
* Compare numbers, dates, currency numerically. Read raw values from `data-value` (or `<time datetime>`) when text is formatted, e.g. `12,104`, `$1.2k`.
* Declare the type per column with `data-type` instead of guessing from content.
* `Array.prototype.sort` is stable; equal rows keep previous relative order.

```javascript
const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

function sortRows(rows, index, type, direction) {
  const factor = direction === 'ascending' ? 1 : -1;
  // Prefer the raw value when the displayed text is formatted.
  // This reads the DOM on every comparison; for large tables, read each row's value once before sorting.
  const value = (row) => row.cells[index].dataset.value ?? row.cells[index].textContent.trim();
  return rows.sort((a, b) =>
    factor * (type === 'number' ? value(a) - value(b) : collator.compare(value(a), value(b)))
  );
}
```

## Reorder the existing rows

**MANDATORY:** Move existing `<tr>` elements within `<tbody>`. Do not rebuild the table/`<tbody>` with `innerHTML` or re-render: this discards focus and row state and breaks view transitions (which match old/new elements by identity). Never move the header row.

```javascript
// Moving every row to the end in sorted order is enough; no need to compute minimal moves.
function reorder(container, orderedRows) {
  for (const row of orderedRows) container.moveBefore(row, null);
}
```

**DO NOT** fake order with CSS `order`; DOM order must match visual order for keyboard and screen reader users.

## Optionally animate the reorder

Animation is optional; sorting works without it. For when to animate, reduced-motion handling, and rapid clicks, see `dynamic-sort` (via `npx -y modern-web-guidance@latest retrieve "dynamic-sort"`). Skip animation for large tables.

```css
tbody tr {
  /* Derives a unique name from each row's identity. */
  view-transition-name: match-element;
}

@media (prefers-reduced-motion: reduce) {
  ::view-transition-group(*),
  ::view-transition-old(*),
  ::view-transition-new(*) {
    animation: none;
  }
}
```

```javascript
// Scoped to the table so the rest of the page stays interactive during the animation.
function reorderWithTransition(rows) {
  table.startViewTransition(() => reorder(tbody, rows));
}
```

* **DO NOT** put `aria-live` on the table (it announces every moved row). Use one `role="status"` element, visually hidden (not `display: none`) via `clip-path: inset(50%)` and 1px size.

## Narrow screens

Wrap the table in a horizontal scroller (`overflow-x: auto`) with `role="region"`, a caption-derived accessible name via `aria-labelledby`, and `tabindex="0"` for keyboard scrolling. Give the table `min-inline-size` so columns do not collapse.

## Common mistakes

* **DO NOT** re-render `<tbody>`/`<table>` on sort: loses focus/state, breaks view transitions.
* **DO NOT** put `aria-live` on the table or announce each row.
* **DO NOT** leave `aria-sort` on multiple headers.
* **DO NOT** change button labels to actions ("Sort ascending"); keep column name, `aria-sort` conveys state.
* **DO NOT** sort formatted strings for numeric/date values.

## Fallbacks

Baseline status for Invoker commands: Newly available since 2025-12-12.
Supported: Chrome 135 (Apr 2025), Edge 135 (Apr 2025), Firefox 144 (Oct 2025), Safari 26.2 (Dec 2025).

Without invoker commands, `command` never fires and header buttons do nothing. Feature-detect; if missing, add a `click` listener per header button running the same sort function. Mouse, touch, and keyboard then behave identically.

```javascript
// Only without invoker commands: in supporting browsers a click also fires `command`,
// so an unconditional click listener would sort twice and undo the first sort.
if (!('commandForElement' in HTMLButtonElement.prototype)) {
  for (const button of table.tHead.querySelectorAll('button[command="--sort"]')) {
    button.addEventListener('click', () => sortBy(button));
  }
}
```

**DO NOT** fall back to `pointer-events: none`: buttons stay focusable and keyboard-activatable, so keyboard users reach controls that do nothing.

Buttons do nothing without JavaScript either way; add them from script if the table must stay fully readable without it.

Support for Element-scoped view transitions: Limited availability.
Supported: Chrome 147 (Apr 2026), Edge 147 (Apr 2026).
Unsupported: Firefox, Safari.

Support for moveBefore(): Limited availability.
Supported: Chrome 133 (Feb 2025), Edge 133 (Feb 2025), Firefox 144 (Oct 2025).
Unsupported: Safari.

If your Baseline target lacks `moveBefore()` or element-scoped view transitions, use `dynamic-sort` fallbacks (via `npx -y modern-web-guidance@latest retrieve "dynamic-sort"`); sorting and announcements still work.
