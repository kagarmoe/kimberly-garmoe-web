# Branded Select Styling

The customizable select API styles `<select>` declaratively with CSS to match your brand system. With `appearance: base-select`, you access the select's internal shadow DOM and style the button, options picker list, arrow icon, and checkmark indicator with standard CSS.

Previously, a fully branded select required rebuilding in JavaScript, often breaking accessibility, keyboard navigation, and native form integration. `appearance: base-select` gives a custom look while the browser handles focus management, top-layer rendering, and accessibility bindings.

## How to Implement

To implement branded select styling:

1. Opt-in to customization: Apply `appearance: base-select` to both `<select>` and the `::picker(select)` pseudo-element (which targets the option drop-down list).
2. Structure the custom button (Optional): Define a `<button>` directly inside `<select>` to replace the default trigger. Inside it, use `<selectedcontent>` to represent the text or content of the currently selected option.
3. Style the Picker List: Use `::picker(select)` for typography, background colors, borders, and shadows on the dropdown list. The browser renders it in the top layer, so `z-index` conflicts are gone.
4. Style Internal Icons:
   - Use `select::picker-icon` to style or replace the arrow icon.
   - Use `option::checkmark` to style the checkmark indicator next to the active option.
5. Style Options: Apply styles to `<option>` elements for hover states, padding, and layout.

## Example Code: Branded Courier Select

This example shows a custom select with a monospace font and dashed borders for a "parcel" aesthetic.

```css
/* Enable customization for the select and its picker */
.brand-select,
.brand-select::picker(select) {
  appearance: base-select;
}

/* Style the visible trigger button */
.brand-select {
  font-family: 'Courier New', monospace;
  background-color: #fffaf0;
  color: #8b4513;
  border: 2px dashed #8b4513;
  border-radius: 4px;
  padding: 0.75rem;
  font-size: 1rem;
  cursor: pointer;
}

/* Style the dropdown options list */
.brand-select::picker(select) {
  font-family: 'Courier New', monospace;
  background-color: #fffaf0;
  border: 2px dashed #8b4513;
  border-radius: 4px;
  padding: 0.5rem;
}

/* Customize internal part colors to match text */
.brand-select::picker-icon {
  color: #8b4513;
}

.brand-select option::checkmark {
  color: #8b4513;
}

/* Style individual options and hover effects */
.brand-select option {
  padding: 0.5rem;
  border-radius: 4px;
  color: #8b4513;
  cursor: pointer;
}

.brand-select option:hover {
  background-color: #fdf5e6;
}
```

```html
<label for="preferences">Select shipping preference</label>
<select class="brand-select" id="preferences" name="preferences">
  <button>
    <selectedcontent></selectedcontent>
  </button>
  <option value="standard">Standard Shipping</option>
  <option value="express" selected>Express Shipping</option>
  <option value="overnight">Overnight Delivery</option>
</select>
```

## Strategic Implementation & Best Practices

- DO use `appearance: base-select` when your design system needs visual consistency across form controls that standard cross-browser overrides can't achieve.
- DO NOT use it if you rely on the operating system native picker (e.g., the standard scroll wheel picker on iOS). `base-select` opts out of native mobile UI controls for web-rendered top-layer menus.
- DO verify color contrast meets WCAG (at least `3:1` with the background). The picker allows ad hoc colors; keep text legible on custom backgrounds.
- Test layout. `appearance: base-select` removes default sizing to the longest option width; use a fixed width or flex/grid constraints to prevent layout shifts.
- Ensure your `<select>` has a `name` and associated `<label>` for screen reader accessibility and standard form submission despite the custom UI.
- Use standard `value` attributes on options so form submission works as before.

## Fallback strategies

### Fallbacks & browser support for Customizable `<select>`

Customizable <select>: Limited availability.
Supported by: Chrome 135 (Apr 2025), Edge 135 (Apr 2025), and Safari 27 (Sep 2026).
Unsupported in: Firefox.

Without `appearance: base-select`, `<select>` degrades to a standard operating system dropdown.

- Non-Text Content Ignored: Older browsers strip HTML tags (like `<svg>` or `<div>`) inside `<option>` and render only text nodes. Ensure `<option>` text is readable and meaningful alone.
- HTML Structure Handling: Standard parsers may ignore `<button>` and `<selectedcontent>` inside `<select>` or treat them as invalid. No heavy JavaScript polyfills are strictly required for progressive enhancement if standard text is a readable fallback.

```javascript
document.addEventListener("DOMContentLoaded", () => {
  // Check if browser supports base-select value
  if (!CSS.supports("appearance", "base-select")) {
    // Custom select overrides are not supported natively.
  }
});
```
