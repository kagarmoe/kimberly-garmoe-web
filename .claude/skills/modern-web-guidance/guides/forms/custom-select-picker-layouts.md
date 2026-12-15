# Custom Select Picker Layouts

`appearance: base-select` lets you style a `<select>` and its picker (via `::picker(select)`) like regular HTML elements. With modern CSS layout such as Grid or Flexbox, replace the traditional stacked list with a rich menu without custom JS; for example, `display: grid` styles options as a 2D grid of cards. Use it for color pickers, emoji selectors, or product variants where a rich menu beats a list.

## How to Implement

### 1. Activate Base Styling

Apply `appearance: base-select` to the `<select>` element and its picker pseudo-element `select::picker(select)`:

```css
select.grid-picker {
  &, &::picker(select) {
    appearance: base-select;
  }
}

```

### 2. Style the Picker Container

Target `select:open::picker(select)` with `display: grid` (or `display: flex`) and define columns and gaps as for any container.

```css
select.grid-picker:open::picker(select) {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1rem;
}
```

IMPORTANT: `:open` is necessary; styling `select::picker(select)` without it makes the picker visible even when the select is closed!

### 3. Style the Options

Target `<option>` elements to style them as grid items or cards; add images, SVGs, or complex layouts inside.

```css
/* Style options as grid cards */
.grid-picker option {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  /* padding, border-radius, background, etc. */
}
```

### 4. Style the selected option

Style the selected *option* with `option:checked`. For example:

```css
.grid-picker option:checked {
  position: relative;
  border: 2px solid var(--primary-color);
  background-color: oklab(from var(--primary-color) l a b / 8%);
}
```

As with any UI control, do not communicate state with color alone. Use multiple indicators (e.g. colors, border thickness, checkmark) to show the selected option, with at least one at 3:1 contrast against the background.

### 5. (Optional) Style the selected option checkmark

By default, the browser renders a checkmark as the first child of every `<option>`, behaving like a `::before` with `content: "" / ""` before any author-provided `::before`. For unselected options it is hidden via `visibility: hidden`.

Style it with `::checkmark`, or hide it if selection is conveyed by styling or a custom indicator. For example, to place it at the top-right corner:

```css
select.grid-picker {
  > option::checkmark {
    /* Hide the checkmark for unselected options */
    display: none;
  }

  > option:checked {
    position: relative;

    &::checkmark {
      position: absolute;
      inset-block-start: -.4em;
      inset-inline-end: -.5em;
      display: flex;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      min-inline-size: 1.6em;
      aspect-ratio: 1;
      padding-bottom: 0.12em;
      padding-left: 0.05em;
      border-radius: 50%;
      background: var(--primary-color);
      color: white;
      font-size: 70%;
      font-weight: bold;
    }
  }
}
```

**Tip:** When painting a container (e.g. a circle) around the checkmark, nudge it slightly toward the top (as with `padding-bottom` and `padding-left` here) for optical centering. Do NOT use `padding-inline-start` or `padding-block-end`: they change with writing mode; the checkmark shape does not.

### 6. (Optional) Customize the selected option display

By default, `<select>` shows a text-only version of the selected option. For rich content, use `<selectedcontent>` inside a `<button>`, and/or display the selected option differently (e.g. hide details).

**DO NOT** use `<selectedcontent>` without the surrounding `<button>`, or it becomes part of the picker like any other content element.

### Best practices

- Test layout behavior: `appearance: base-select` removes default sizing by longest option width. Set a fixed width or flex/grid constraints to prevent layout shifts.
- Ensure `<select>` has a `name` and associated `<label>` so the custom UI stays accessible to screen readers and works with standard form submission.
- Use standard `value` attributes on options so submission works as before.

## Accessibility

A native `<select>` handles only linear Up/Down navigation: Left/Right do nothing in the open picker, and Up/Down move sequentially regardless of rows and columns.

For grid-following horizontal navigation, intercept `keydown` for `Left` and `Right` and focus the nearest option in that direction (e.g. via `getBoundingClientRect()`). Choose the next/previous item with DOM geometry methods (e.g. `getBoundingClientRect()`), not CSS string parsing such as `grid-template-columns` or `grid-column`, which is brittle for complex grids, subgrid, RTL, and other layouts. Do not overengineer; use known layout invariants.

**Note:** This _only_ addresses keyboard navigation. `<select>` and `::picker()` keep default roles (`menu` or `listbox`), which cannot be overridden and may not contain an element with `role="grid"`; grid semantics in `::picker()` violate its content model. Because grid roles are not conveyed to screen readers, ensure `Down` and `Up` still move sequentially to next/previous (e.g. flow the grid in columns or group columns with `<optgroup>`), even when `Left` and `Right` are scripted, so screen reader users visit all options. Otherwise, you may need a custom solution using the popover API, anchor positioning, and `role="grid"`.

Keep the focus indicator at least 3:1 contrast against the background or adjacent color.

## Fallback Strategy

### Fallbacks & browser support for Customizable `<select>`

Browser support for Customizable <select>: Limited availability.
Supported by: Chrome 135 (Apr 2025), Edge 135 (Apr 2025), and Safari 27 (Sep 2026).
Unsupported in: Firefox.

Without `appearance: base-select`, `<select>` degrades to a standard OS dropdown.

- **Non-Text Content Ignored**: Older browsers strip HTML tags (e.g. `<svg>`, `<div>`) inside `<option>` and render only text nodes; keep option text readable and meaningful alone.
- **HTML Structure Handling**: Standard parsers may ignore `<button>` and `<selectedcontent>` inside `<select>` or treat them as invalid. No heavy JS polyfill is required for progressive enhancement if standard text is a readable fallback.

```javascript
document.addEventListener("DOMContentLoaded", () => {
  // Check if browser supports base-select value
  if (!CSS.supports("appearance", "base-select")) {
    // Custom select overrides are not supported natively.
  }
});
```
