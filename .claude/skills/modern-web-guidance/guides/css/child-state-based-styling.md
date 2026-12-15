# Child State Based Styling
CSS selectors historically traversed only downwards: Style child from its parent, not parent from its child. `:has()` lets conditionally style container from its descendants' presence/state. Combine `:has()` with state pseudo-classes (`:checked`, `:focus`, `:valid`, `:invalid`, `:not()`) to build interactive UI in CSS without JavaScript toggling "modifier" classes (like `.is-active`/`.has-error`) on parents. Useful when components respond to internal interactions: Localized theme toggle reacts to checkbox (`:checked`), form group highlights error (`:invalid`), card elevates when child link is focused (`:focus-within`).
## Implementing state-based container styling
MANDATORY: Use `:has()` on container to detect specific state (e.g. `:checked`, `:focus`, `:invalid`) of its interactive child. To build component changes its styling based on child's state:
1. Define default styling: Set CSS variables on container for its base state.
2. Apply state-based overrides: Target container with `:has([child-selector]:[state])` and redefine CSS variables for active/alternate state. *Example: A component changes theme based on child toggle.*
```css
/* 1. Define the default state on the component container */
.theme-card {
  /* Using custom properties makes state-switching cleaner */
  --card-bg: #ffffff;
  --card-text: #333333;
  --card-border: #cccccc;

  background-color: var(--card-bg);
  color: var(--card-text);
  border: 1px solid var(--card-border);

  /* Use a transition for smooth state changes */
  transition: background-color 0.3s, color 0.3s;
}

/* 2. Apply styles when the child enters the specific state */
/* MANDATORY: Target the container and use :has() to check the descendant's state */
.theme-card:has(.theme-toggle:checked) {
  /* Override the properties for the active or alternate state */
  --card-bg: #222222;
  --card-text: #f0f0f0;
  --card-border: #555555;
}
/* You can also combine :has() and :not() to target specific negative states */
/* This selects a card that DOES NOT have a toggle in the checked state */
.theme-card:not(:has(.theme-toggle:checked)) {
  /* Optional: Explicit styles for the unchecked state if needed */
}
```

```html
<!-- The container element that receives the styling -->
<div class="theme-card">
  <!-- The child element whose state controls the parent -->
  <label>
    <input type="checkbox" class="theme-toggle">
    Enable Dark Mode
  </label>

  <h2>Card Title</h2>
  <p>The style of this entire card is controlled by the checkbox above.</p>
</div>
```
Performance tip: Scope `:has()` to most specific container possible (like `.theme-card`). Avoid high-level anchors like `body:has(...)` for localized styling; broad `:has()` queries can trigger more layout recalculations.
## Fallback strategies
Baseline for:has(): Widely available since 2023-12-19. Support: Chrome 105 (Sep 2022), Edge 105 (Sep 2022), Firefox 121 (Dec 2023), and Safari 15.4 (Mar 2022). If state-based styling is critical to UX/page layout, give fallback for browsers without `:has()`. For purely decorative effects, `:has()` is progressive enhancement and needs no fallback. MANDATORY: For critical-feature fallbacks, use `@supports not selector(:has(*))` in CSS to define traditional class-based fallback. If critical state change relies on user interaction, use small inline script with `CSS.supports()` to toggle class on equivalent JavaScript event (e.g. `change`, `focus`, `blur`).
```css
/* Fallback CSS for older browsers */
/* We check if the browser DOES NOT support the :has() selector */
@supports not selector(:has(*)) {
  /* Define a traditional modifier class that applies the exact same overrides */
  .theme-card.is-active {
    --card-bg: #222222;
    --card-text: #f0f0f0;
    --card-border: #555555;
  }
}
```

```javascript
/* Fallback JavaScript for older browsers */
/* Check for support before running the script to avoid unnecessary work in modern browsers */
if (!CSS.supports('selector(:has(*))')) {
  const toggle = document.querySelector('.theme-toggle');
  const card = document.querySelector('.theme-card');

  if (toggle && card) {
    // Manually toggle the fallback class when the input state changes
    toggle.addEventListener('change', (e) => {
      card.classList.toggle('is-active', e.target.checked);
    });
  }
}
```
