# Rich Media Picker (Customizable Select)

The native `<select>` was hard to style and accepted only plain text options. `appearance: base-select` is a declarative, CSS-only opt-in to a customizable `<select>` state. Developers can put rich HTML—images, SVGs, complex layouts—inside `<option>` elements while retaining native keyboard accessibility and form integration. Use this pattern to replace heavy custom select components with standard native elements.

## How to Implement

To implement a rich media picker with the Customizable Select API:

1. Opt-in to base styles: Apply `appearance: base-select` to `<select>` and its internal picker via `::picker(select)`. This changes the browser's HTML parser for `<select>` contents.
2. Define the Button Content: Use standard `<button>` and `<selectedcontent>` inside `<select>` to define the closed-picker display. `<selectedcontent>` automatically mirrors the selected option's content. This is required to show the currently selected rich content in the button.
3. Use Rich Content inside Options: Place images, SVGs, and other HTML tags inside `<option>` tags. Before this API, browsers stripped tags from `<option>` and rendered plain text only.
4. Style the Popover: Style the dropped-down options list via `::picker(select)`. It renders in the top layer, so you do not need to fight `z-index`. The Anchor Positioning API positions options natively.

## Example Code: Rich Role Picker

```html
<label for="role-picker">Select your role</label>
<select class="custom-select" name="role" id="role-picker">
  <button>
    <selectedcontent></selectedcontent> <!-- Mirrors the selected option's content automatically so you do not need JS to update the button -->
  </button>

  <!-- Define concise aria-label values on options whose mirrored rich content would otherwise read awkwardly as a concatenated string -->
  <option value="frontend">
    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
    </svg>
    <div class="option-text">
      <span class="option-title">Frontend Developer</span>
      <span class="option-desc">React, Vue, CSS</span>
    </div>
  </option>

  <option value="backend">
    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <rect x="2" y="12" width="20" height="14" rx="2" ry="2"></rect>
    </svg>
    <div class="option-text">
      <span class="option-title">Backend Developer</span>
      <span class="option-desc">Node.js, Python</span>
    </div>
  </option>
</select>
```

```css
select.custom-select,
select.custom-select::picker(select) {
  appearance: base-select; /* MUST opt-in both the select and its picker to enable the customizable state, otherwise browser standard rendering applies */
}

select.custom-select {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 12px;
  background-color: #1e293b;
  border: 1px solid #334155;
  border-radius: 8px;
  color: #f1f5f9;
  cursor: pointer;
}

select.custom-select::picker(select) {
  background-color: #0f172a;
  border: 1px solid #334155;
  border-radius: 8px;
  padding: 8px;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.5);
  width: anchor-size(width); /* Uses Anchor Positioning API to keep the dropdown precisely aligned to the button trigger width */
}

select.custom-select option {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px;
  border-radius: 4px;
  cursor: pointer;
}

select.custom-select option:hover {
  background-color: #1e293b;
}

/* Remove standard OS checkmark for base-select */
select.custom-select option::checkmark {
  display: none;
}

/* MANDATORY: Provide multiple visual indicators (e.g., prominent background color and bold title font) to communicate the checked state cleanly */
select.custom-select option:checked {
  background-color: #3b82f6;
  color: #ffffff;
}
select.custom-select option:checked .option-title {
  font-weight: 700;
}
```

## Strategic Implementation & Best Practices

- DO use `appearance: base-select` when you need complex option layouts (icons, descriptions, images) that previously required heavy JavaScript UI frameworks.
- DO NOT use ad-hoc elements if performance lags; the browser handles native keyboard focus natively.
- DON'T use z-index on the picker. The picker renders in the top layer and overrides relative `z-index` of page content.
- DO hide secondary details (like descriptions) in the button state if they take too much space: `.custom-select selectedcontent .option-desc { display: none; }`.
- Test layout behavior. `appearance: base-select` removes default browser sizing based on the longest option width. Set a fixed width or flex/grid constraints to prevent layout shifts.
- Ensure `<select>` has a `name` attribute and an associated `<label>`, so the custom UI remains accessible to screen readers and works with standard form submissions.
- Use standard `value` attributes on options so form submission works as before.

## Accessibility considerations

MANDATORY: When the select is expanded and options are visible, make the selected option visibly identifiable. Examples: a custom icon, a sufficiently contrasting outline (clearly different from focus/hover indication), or a sufficiently contrasting background color.

Ensure the rich media picker always has an associated visible label that conveys the required information context, so people can independently select the option they need. This meets WCAG 3.3.2 Labels or Instructions, which requires labels or instructions when content requires user input. Ensure all options include visible text and do not rely solely on an image or colour, so people can select the needed option easily.

Ensure options have enough context to be understood in isolation, because browsers without this feature display all text in one option. For example, the following rich option renders as "Frontend Developer React, Vue, CSS" in non-supporting browsers. Without visual design, this can affect option meaning.

```html
<!-- Rich options -->
<option value="frontend">
  <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
    stroke-linecap="round" stroke-linejoin="round">
    <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
    <line x1="8" y1="21" x2="16" y2="21"></line>
    <line x1="12" y1="17" x2="12" y2="21"></line>
  </svg>
  <div class="option-text">
    <span class="option-title">Frontend Developer</span>
    <span class="option-desc">React, Vue, CSS</span>
  </div>
</option>
```

To fix this, ensure content makes sense regardless of visual styling, and where needed use inclusively hidden text. In the previous example, add `<span class="visually-hidden">Responsibilities include:</span>` and a full stop, so non-supporting browsers give: "Frontend Developer. Responsibilities include: React, Vue, CSS". A full stop also helps indicate where screen readers should pause, helping people understand option text structure. The updated HTML is:

```html
<!-- Rich options -->
<option value="frontend">
  <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
    stroke-linecap="round" stroke-linejoin="round">
    <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
    <line x1="8" y1="21" x2="16" y2="21"></line>
    <line x1="12" y1="17" x2="12" y2="21"></line>
  </svg>
  <div class="option-text">
    <span class="option-title">
      Frontend Developer<span class="visually-hidden">.</span>
      <span class="visually-hidden">Responsibilities include:</span>
    </span>
    <span class="option-desc">React, Vue, CSS</span>
  </div>
</option>
```

This helps ensure equity in information across browsers, whether or not the feature is supported.

DON'T override option text with an `aria-label`. People will miss visible text not included in the `aria-label`, and the issue risks recurring when option text changes later. Instead, ensure the entire option text makes sense in isolation.

DON'T add interactive elements or semantics inside `<option>`. Screen reader users will not hear the announcements and cannot tell that further information is present.

## Fallback Strategies

### Fallbacks & browser support for Customizable `<select>`

Customizable <select>: Limited availability.
Supported: Chrome 135 (Apr 2025), Edge 135 (Apr 2025), and Safari 27 (Sep 2026).
Unsupported: Firefox.

For browsers without `appearance: base-select`, `<select>` degrades gracefully to a standard OS dropdown.

- Non-Text Content Ignored: Older browsers strip HTML tags (like `<svg>` or `<div>`) inside `<option>` and render only text nodes. Ensure `<option>` text content is readable and meaningful alone.
- HTML Structure Handling: Standard parsers may ignore `<button>` and `<selectedcontent>` inside `<select>` or treat them as invalid. No heavy JavaScript polyfills are strictly required for progressive enhancement if standard text is a readable fallback.

```javascript
document.addEventListener("DOMContentLoaded", () => {
  // Check if browser supports base-select value
  if (!CSS.supports("appearance", "base-select")) {
    // Custom select overrides are not supported natively.
  }
});
```
