# Animated Select Picker

The customizable select API animates `<select>` elements and dropdown pickers declaratively with CSS. Combine `appearance: base-select` with `@starting-style` and `allow-discrete` transitions for top-layer transitions without heavy JS libraries.

Native select dropdowns were previously un-animatable because UI rendered outside accessible viewport constraints. With `appearance: base-select`, pickers are styleable and animatable like page elements.

## How to Implement

To implement an animated select picker:

1. Opt-in to customization: Apply `appearance: base-select` to `<select>` and `::picker(select)`.
2. **Enable auto-sizing transitions (Optional):** Define `interpolate-size: allow-keywords` (usually on `:root`) to transition between discrete values like `height: auto` and `height: 0`.
3. **Animate the top-layer container:** Apply entry/exit styles to `::picker(select)`. Include `display` and `overlay` in `transition` and set `transition-behavior: allow-discrete` so the picker stays in the top layer across `display: none`/`block` transitions.
4. **Hook opening with `@starting-style`:** Define baseline styles computed *before* the transition begins. E.g., set opacity to `0` inside `@starting-style` to fade in.
5. **Rotate the icon:** Use pseudo-element focus/active selectors like `:open::picker-icon` to transition (e.g., rotate, translate) the arrow indicator.

## Example Code: Smooth Select Scale and Fade

This example styles a custom select with standard page animations for the picker container.

```html
<!-- Always use a <label> linked via 'for' to the select for accessibility -->
<label for="theme-select">Visual Theme</label>
<select id="theme-select" class="animated-select" name="theme">
  <!-- The <button> inside <select> becomes the visible trigger when appearance: base-select is used -->
  <button>
    <!-- <selectedcontent> automatically displays the content of the chosen <option> -->
    <selectedcontent></selectedcontent>
  </button>
  <option value="system">
    <!-- MANDATORY: Decorative inline SVGs MUST set aria-hidden="true" to prevent redundant screen reader announcement -->
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
      <line x1="8" y1="21" x2="16" y2="21"></line>
      <line x1="12" y1="17" x2="12" y2="21"></line>
    </svg>
    System Default
  </option>
  <option value="light">
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="5"></circle>
      <line x1="12" y1="1" x2="12" y2="3"></line>
      <line x1="12" y1="21" x2="12" y2="23"></line>
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
      <line x1="1" y1="12" x2="3" y2="12"></line>
      <line x1="21" y1="12" x2="23" y2="12"></line>
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
    </svg>
    Light UI
  </option>
</select>
```

```css
/* Opt-in to customizable select */
.animated-select,
.animated-select::picker(select) {
  appearance: base-select;
}

/* Enable auto-keyword transitions (usually set globally at :root) */
:root {
  interpolate-size: allow-keywords;
}

/* Style the visible trigger and icon rotation */
.animated-select {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 0.875rem 1rem;
  font-size: 1rem;
  border-radius: 8px;
  cursor: pointer;
  transition: border-color 0.2s ease;
}

.animated-select::picker-icon {
  transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

.animated-select:open::picker-icon {
  transform: rotate(180deg);
}

/*
 * The Picker Container
 * Uses top-layer animations with `allow-discrete` visibility hooks
 */
.animated-select::picker(select) {
  /* Set a text color with the background so options stay readable on pages with a dark color scheme */
  background: white;
  color: black;
  border-radius: 12px;
  box-shadow: 0 10px 25px -3px rgba(0,0,0,0.1);
  padding: 0.5rem;
  margin-top: 0.25rem;
  width: anchor-size(width);

  transition:
    display,
    overlay,
    opacity cubic-bezier(0.16, 1, 0.3, 1),
    height cubic-bezier(0.16, 1, 0.3, 1);
  transition-duration: 0.4s;
  /* Separate after transition so the shorthand doesn't reset it or fail in older browsers */
  transition-behavior: allow-discrete;
  opacity: 0;
  height: 0;
}

/* Open State */
.animated-select:open::picker(select) {
  opacity: 1;
  height: auto;
}

/* @starting-style to hook the transition on initial popover open */
@starting-style {
  .animated-select:open::picker(select) {
    opacity: 0;
    height: 0;
  }
}

/* Support for SVG inside Options and Selected Content */
.animated-select option svg,
.animated-select selectedcontent svg {
  flex-shrink: 0; /* Prevent icons from shrinking */
  width: 1.25rem;
  height: 1.25rem;
}

/* MANDATORY: Provide multiple indicators (e.g. bold font and distinct background) for the checked state to avoid color-only state communication */
.animated-select option:checked {
  font-weight: 700;
  background-color: #f1f5f9;
  color: black;
}

/* Ensure copy-paste safety for users with motion sensitivities */
@media (prefers-reduced-motion: reduce) {
  .animated-select::picker(select),
  .animated-select::picker-icon {
    transition: none !important;
  }
}
```

## Strategic Implementation & Best Practices

- **DO** use `@starting-style` when animations must trigger exactly when an element transitions from `display: none` to visible.
- **DO NOT** use `allow-discrete` in the `transition` shorthand — older browsers ignore the whole declaration. Unless desirable, use a separate `transition-behavior: allow-discrete`.
- **DO NOT** use ad-hoc scroll locking. Top-layer elements managed by 'base-select' should allow natural backdrop dismiss behavior.
- **DO NOT** set `overflow: hidden` on `::picker(select)`. Keep the picker scrollable so options that do not fit (e.g., high zoom, short viewport) remain reachable.
- **DO** verify reduced motion preferences. Wrap animation constraints in a `prefers-reduced-motion` media query for accessible environments for people with motion sickness.
- Test layout behavior: `appearance: base-select` removes default sizing based on the longest option width. Set a fixed width or flex/grid constraints to prevent layout shifts.
- Ensure `<select>` has a `name` attribute and associated `<label>`, so custom UI remains accessible to screen readers and works with standard form submissions.
- Use standard `value` attributes on options so form submission works as before.

## Fallback strategies

### Fallbacks & browser support for Customizable `<select>`

Customizable <select>: Limited availability.
Supported: Chrome 135 (Apr 2025), Edge 135 (Apr 2025), and Safari 27 (Sep 2026).
Unsupported: Firefox.

Without `appearance: base-select`, `<select>` degrades gracefully to a standard OS dropdown.

- **Non-Text Content Ignored**: Older browsers strip HTML tags (like `<svg>`, `<div>`) inside `<option>` and render only text nodes. Ensure `<option>` text is readable and meaningful alone.
- **HTML Structure Handling**: Parsers may ignore `<button>` and `<selectedcontent>` inside `<select>` or treat them as invalid. No heavy JS polyfills are required for progressive enhancement if standard text is a readable fallback.

```javascript
document.addEventListener("DOMContentLoaded", () => {
  // Check if browser supports base-select value
  if (!CSS.supports("appearance", "base-select")) {
    // Custom select overrides are not supported natively.
  }
});
```
