# Build Accessible Switch Controls

Use the HTML `switch` attribute on `<input type="checkbox" switch>` with a `<label>` for a binary toggle with native form submission, keyboard navigation, and screen reader semantics (see `checkbox` (via `npx -y modern-web-guidance@latest retrieve "checkbox"`) and `forms` (via `npx -y modern-web-guidance@latest retrieve "forms"`)).

## Markup

Add the boolean `switch` attribute to a standard checkbox input:

```html
<label>
  Enable notifications
  <input id="notifications" type="checkbox" switch>
</label>
```

- The label can wrap the input or use `for`/`id`. All styling targets the input, independent of label structure.
- When checked, the input submits its standard checkbox value. In JavaScript, listen for `change` (or `input`) and read `.checked`, not `.value`.

## Styling

Customize the highlight color with `accent-color` (see `brand-consistent-forms` (via `npx -y modern-web-guidance@latest retrieve "brand-consistent-forms"`)). Ensure visible focus styling with a contrast ratio of at least 3:1 against adjacent colors (WCAG 1.4.11 Non-text Contrast):

```css
input[type="checkbox"][switch] {
  accent-color: var(--accent-color, #1769e0);
  margin: 0;
  cursor: pointer;
}

input[type="checkbox"][switch]:focus-visible {
  outline: 3px solid var(--focus-color, #d35400);
  outline-offset: 4px;
}
```

## Fallback strategies

### Fallbacks & browser support for switch-control

<input type="checkbox" switch>: Limited availability.
Supported by: Safari 17.4 (Mar 2024).
Unsupported in: Chrome, Edge, and Firefox.

If your Baseline target lacks `<input type="checkbox" switch>`, load `input-switch-polyfill` only when `'switch' in HTMLInputElement.prototype` is `false`, never unconditionally. It sets `role="switch"`, applies switch styling (`appearance: none`), syncs computed `accent-color`, and adds pointer drag support.

Use your project's package-loading approach. This example assumes module specifiers resolve:

```javascript
if (!('switch' in HTMLInputElement.prototype)) {
  import('input-switch-polyfill');
}
```

### Fallbacks & browser support for accent-color

accent-color: Limited availability.
Supported by: Chrome 93 (Aug 2021), Edge 93 (Sep 2021), Firefox 92 (Sep 2021), and Safari 26.2 (Dec 2025).

`accent-color` is progressive enhancement; browsers without support use default UI colors.
