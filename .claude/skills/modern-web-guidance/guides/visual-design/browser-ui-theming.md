# Theming browser-generated UI

Most browser-generated UI can be customized with CSS. Modern features degrade gracefully in older browsers, so a polyfill or fallback is often unnecessary.

Before you re-create browser UI (form controls, scrollbars, selections, error messages, etc.), verify that:
1. modern CSS can't customize the browser UI enough for your needs,
2. the customization is critical enough to justify re-creating built-in UI — notably losing accessible semantics, keyboard handling, IME, and AT integration that native UI provides for free.

Examples:
- Use `::selection` to customize highlighted text colors.
- DON'T apply `user-select: none` to content text — it breaks copy-paste, translation tools, and AT "read from here" gestures. Limit it to chrome (drag handles, toolbars, redundant button labels).
- Use `accent-color` to apply the page accent color to browser-generated UI.
- Use `color-scheme` to make browser UI adapt to light/dark mode.
- Use `scrollbar-color` to customize scrollbar colors. Keep the thumb visibly distinct from the track (contrast ≥3:1).
- DON'T use `scrollbar-width` with any value other than `auto`, unless another accessible scrolling option exists. `scrollbar-width: thin` provides a thumb, but its target size is too small for some users.
- Use `:user-invalid` / `:user-valid` for validity styling, not `:invalid` / `:valid`. They match only after user interaction, avoiding flagging required-empty fields as errors on load. When targeting `input` broadly, exclude range sliders (e.g., `input:not(input[type="range"]):user-valid`) so slider adjustment doesn't apply validity borders or backgrounds.
- Buttons and text fields (including `<textarea>`) can generally be styled as normal elements.
- Use `font-size` to scale and other textual properties to control typography
- Use text color contrast of at least 4.5:1 between foreground and background for regular text, or at least `3:1` for large-scale text (18 point or 14 point bold).
- Use contrast of at least `3:1` between adjacent colors for non-text content.

### Styling textual fields (`<input>` & `<textarea>`)

For most styling (e.g., colors, borders, backgrounds, typography), treat them as normal text containers.

- Use `:placeholder-shown` and `::placeholder` to style input placeholders.
- Use `field-sizing: content` to size text fields to content.
- For `<textarea>`, use `resize: vertical` to disable horizontal resizing.
- Don't use `resize: none` on `<textarea>` without another resizing mechanism, like `field-sizing: content;` or custom resize buttons.

### Multiple choice controls (select, radios, checkboxes)

- To select one dropdown option: use `<select>` + `appearance: base-select` + `::picker(select)`. See `branded-select-styling` (via `npx -y modern-web-guidance@latest retrieve "branded-select-styling"`)
- To select one or more inline options: use `<input type=checkbox>` or `<input type=radio>` inside a `<label>` per option. Style with `label:has(:checked)`.
- Style checkboxes, radios, and switches with `appearance: none` + generated content (`::before`/`::after`) or background images for the checked state.
<!-- Customizable select listbox version currently buggy + this has much better browser support -->

### Non-textual `<input>`s (buttons, sliders, file inputs etc.)

- File inputs: use `::file-selector-button` to style the button.
- Don't use `<input>` with `type` of `button`, `submit`, or `reset`. Use `<button>` and style it as a regular element.
- Sliders: use `appearance: none` + thumb pseudo-elements (`::-webkit-slider-thumb`, `::-moz-range-thumb`, etc.) and track pseudo-elements (`::-webkit-slider-runnable-track`, `::-moz-range-track`, etc.) for granular control.
