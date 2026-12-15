# Customize the styling of autofilled form fields

Use CSS `:autofill` to replace the browser default highlight on autofilled `<input>`, `<select>`, and `<textarea>`. It matches browser-filled fields or autofill-suggestion choices, and stops after user edits, even with identical value.

It never matches checkbox, radio, file, button inputs, form-associated custom elements, or `contenteditable` (browsers do not autofill those). Native controls inside custom element shadow DOM match; style from inside or via `::part(name):autofill`.

## How to implement

- Add at least one non-color indicator (e.g. thicker inset ring); the browser default is color only.
- Do not remove the focus outline (`outline: none`). If using `outline` for autofill styling, give `:autofill:focus-visible` an outline differing by more than color (thickness, style, offset) so focus stays perceivable.
- Do not change layout-affecting properties (`border-width`, `padding`); the state toggles with user activity and would shift content.

```css
input:autofill {
  /* Non-color indicator without layout shift: a thicker inset ring */
  box-shadow: inset 0 0 0 2px var(--autofill-ring-color);
  border-color: var(--autofill-ring-color);
}
```

### Overriding the background and text color

Prefer keeping browser background/text color: users learned the default highlight means "autofilled", and replacing it breaks that association.
All browsers also set `background-color`, `background-image`, and `color` on autofilled fields with `!important` in UA stylesheets, so overriding needs workarounds.

If your design requires it:

```css
input:autofill {
  /* Fill: an inset box-shadow paints over the UA's `!important` background */
  box-shadow:
    inset 0 0 0 2px var(--autofill-ring-color),
    inset 0 0 0 100vmax var(--autofill-background-color);
  /* Text color: -webkit-text-fill-color is not set by the UA */
  -webkit-text-fill-color: var(--autofill-text-color);
  /* The caret still follows the UA's `color`, so set it explicitly */
  caret-color: var(--autofill-text-color);
}
```

Caveats:
- The UA text color is `FieldText`: black in light scheme, white in dark. Keep the fill legible against it (e.g. `light-dark()`) so the field stays readable if the text color override fails.
- The fill paints over the browser color, not the page background. Use an opaque `--autofill-background-color`.
- The rule replaces any other field `box-shadow` (e.g. a `box-shadow` focus ring); repeat those shadows in the declaration.
- `-webkit-text-fill-color` changes painted text only. `color`, and therefore `currentColor`, still resolve to UA `FieldText`.

## Fallback strategies

Browser support for :autofill: Limited availability.
Supported: Chrome 110 (Feb 2023), Edge 110 (Feb 2023), Safari 15 (Sep 2021).
Unsupported: Firefox.

Firefox matches `:autofill` only on autofilled username/password fields (bug 1923525). No workaround; other fields keep the default tint.

Chrome <110 and Safari <15 support only `:-webkit-autofill`. If in your Baseline target, wrap both names in `:is()` so an unrecognized pseudo-class does not invalidate the whole rule:

```css
input:is(:autofill, :-webkit-autofill) {
  /* same declarations as above */
}
```

This is progressive enhancement: unsupported browsers keep default highlighting. Do not add a JavaScript fallback.
