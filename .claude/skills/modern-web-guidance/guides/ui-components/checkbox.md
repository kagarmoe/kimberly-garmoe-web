# Styling Checkboxes

Use semantic HTML with each checkbox associated with its label: nest `<input>` in `<label>`, or match label `for` to input `id`.

Style checkboxes two ways: customize native appearance with `accent-color`, or override default presentation with `appearance: none` on `<input type="checkbox">`.

## Native customization with `accent-color`

For simple, brand-consistent styling that keeps native rendering, keyboard behavior, validation, and OS focus indicators, use `accent-color`.

```css
.checkbox-native {
  accent-color: #1a73e8;

  /* Sizing is controlled via relative units */
  inline-size: 1.25em;
  aspect-ratio: 1;
  margin: 0;
  cursor: pointer;
}
```

## Fully custom styling with `appearance: none`

Use `appearance: none` for control over checkbox shape, size, states, or indicators. It removes native visual styling while `<input>` stays the interactive target.

Set relative sizes for `--checkbox-size` and `--checkbox-icon-size`, because `appearance: none` removes browser defaults. Keep the icon smaller than the checkbox for border and padding space.

```css
/* Reusable SVG assets */
:root {
  --icon-check: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='3.5' stroke-linecap='round' stroke-linejoin='round'><polyline points='20 6 9 17 4 12'></polyline></svg>");
  --icon-dash: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='4.5' stroke-linecap='round' stroke-linejoin='round'><line x1='5' y1='12' x2='19' y2='12'></line></svg>");
}

/* Custom checkbox */
.checkbox-custom {
  --checkbox-size: 1.25em;
  --checkbox-icon-size: 0.7em;

  appearance: none;
  display: inline-grid;
  place-content: center;
  inline-size: var(--checkbox-size);
  aspect-ratio: 1;
  margin: 0;
  border: 2px solid currentColor;
  cursor: pointer;

  &::before {
    content: "";
    inline-size: var(--checkbox-icon-size);
    aspect-ratio: 1;
    background-color: currentColor;
    mask: var(--checkbox-icon) no-repeat center / contain;
    scale: 0;

    @media (prefers-reduced-motion: no-preference) {
      transition: scale 150ms ease;
    }

    @media (forced-colors: active) {
      background-color: CanvasText;
    }
  }

  &:checked {
    --checkbox-icon: var(--icon-check);
  }

  &:indeterminate {
    --checkbox-icon: var(--icon-dash);
  }

  &:is(:checked, :indeterminate)::before {
    scale: 1;
  }

  &:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: 2px;
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }
}
```


## The indeterminate state

Set the indeterminate state in JavaScript with the `indeterminate` DOM property (`checkbox.indeterminate = true`), not an HTML attribute. Ensure `:indeterminate` looks distinct from `:checked` and unchecked states:

* **Native (`accent-color`):** Styled automatically with element `accent-color` (no `:indeterminate` rule needed).
* **Custom (`appearance: none`):** Set `--checkbox-icon` to `var(--icon-dash)` on `.checkbox-custom:indeterminate`, as shown above.

```js
const selectAll = document.querySelector("#select-all");
selectAll.indeterminate = true;
```

## Accessibility and interaction

- **DO** use `:focus-visible` rather than `:focus` for custom checkbox focus indicators, so distinct outline appears for keyboard navigation but not pointer clicks.
- **DO NOT** use `outline: none` or hide focus indicators on checkboxes.
- **DO** give focus indicators at least `3:1` contrast with background color
- **DO** give checked and indeterminate state colors at least `3:1` contrast with background color
- **DO** ensure checkbox or wrapping `<label>` provides interactive hit target at least `44px x 44px`, while keeping visual checkbox box sized in relative units:
  ```css
  label {
    display: inline-flex;
    align-items: center;
    gap: 0.65rem;
    min-block-size: 44px;
    cursor: pointer;
  }
  ```
- **DO** provide `:disabled` style variant lowering opacity and setting `cursor: not-allowed` to show inactive states clearly.

### Issues to be aware of when using accent-color

Browser rendering of `accent-color` varies. For indicators painted over the accent background, such as checkbox marks and radio dots, browsers use different treatments:
- **Chromium** and **Firefox** generally select contrasting indicator color.
- **Safari** may keep a white indicator in light mode or black in dark mode while changing the accent color behind it. Contrast may be insufficient for some colors; test important combinations in both schemes. Do not assume Safari picks the best-contrast indicator.

## Fallback strategies

### Fallbacks & browser support for accent-color

Browser support for accent-color: Limited availability.
Supported by: Chrome 93 (Aug 2021), Edge 93 (Sep 2021), Firefox 92 (Sep 2021), and Safari 26.2 (Dec 2025).

`accent-color` property is progressive enhancement.
Browsers without this property ignore it and use default UI colors.

### CSS Masks

Baseline status for Masks: Widely available. It's been Baseline since 2023-12-07.
Supported by: Chrome 120 (Dec 2023), Edge 120 (Dec 2023), Firefox 53 (Apr 2017), and Safari 15.4 (Mar 2022).
