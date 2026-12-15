# Animate to Intrinsic Sizes

Animating to dynamic sizes like `block-size: auto` or `inline-size: max-content` historically meant JavaScript or fragile "max-height" hacks. `interpolate-size` and `calc-size()` let browser natively interpolate between fixed lengths and intrinsic keywords.

## Implementation steps

1.  Opt-in to keyword interpolation: Apply `interpolate-size: allow-keywords` to parent (typically `:root`) to enable transitions for properties using intrinsic keywords.
2.  Define transition: Set `transition` for sizing property (e.g., `block-size`, `inline-size`) on target.
3.  Use intrinsic keywords: Change sizing property to supported intrinsic keyword—`auto`, `min-content`, `max-content`, `fit-content`, or (for flex-basis) `content`—during interaction (e.g., `:hover` or state class).
4.  Perform calculations (Optional): Use `calc-size()` for math on intrinsic size (e.g., `auto + 2rem`). It also supports `any` for basis-agnostic calculations.

## Example: Generic Expansion Pattern

Apply this to any container ("Show More" section, navigation menu) to transition between restricted height and natural size.

```css
/* Opt-in globally for all children */
:root {
  /* MANDATORY: Transitions to intrinsic keywords are disabled by default for compatibility */
  interpolate-size: allow-keywords;
}

.expandable-container {
  /* 1. Define a fixed initial size (or 0) and hide overflow */
  block-size: 100px;
  overflow: hidden;
  
  /* 2. Transition the sizing property */
  transition: block-size 0.4s ease-out;
}

.expandable-container.is-expanded {
  /* 3. Smoothly animate to the intrinsic natural height */
  block-size: auto;
}
```

## Example: Calculated Intrinsic Inline-Size

```css
.badge {
  inline-size: 40px;
  overflow: hidden;
  white-space: nowrap;
  transition: inline-size 0.3s ease;
}

.badge:is(:hover, :focus-visible) {
  /* calc-size(basis, calculation) */
  /* 'size' refers to the evaluated basis (max-content in this case) */
  inline-size: calc-size(max-content, size + 20px);
}
```

## Example: Transition from Intrinsic to Fixed

You can animate in reverse: start from natural size and collapse to specific length, for "dismissible" components.

```css
.collapsible-alert {
  /* 1. Start with the natural content height */
  block-size: auto;
  overflow: hidden;
  transition: block-size 0.5s ease-in-out, opacity 0.5s ease;
}

.collapsible-alert.is-dismissed {
  /* 2. Smoothly collapse to zero */
  block-size: 0;
  opacity: 0;
  pointer-events: none;
}

/* MANDATORY Copy-Paste Safety: Disable sizing animations for sensitive users */
@media (prefers-reduced-motion: reduce) {
  .expandable-container,
  .badge,
  .collapsible-alert {
    transition: none !important;
  }
}
```

```javascript
// MANDATORY Accessibility Synchronization: Ensure elements collapsed to zero dimensions are removed from the assistive technology tree, and sync aria-expanded states on triggers.
const alertElement = document.querySelector('.collapsible-alert');
function dismissAlert() {
  alertElement.classList.add('is-dismissed');
  // Waits for the transitions the class starts, ignoring any other animations
  // on the element; under reduced motion there are none
  const transitions = alertElement.getAnimations().filter((animation) => animation instanceof CSSTransition);
  Promise.allSettled(transitions.map((transition) => transition.finished)).then(() => {
    if (alertElement.classList.contains('is-dismissed')) {
      alertElement.hidden = true;
    }
  });
}

// Example trigger syncer
const triggerBtn = document.querySelector('.accordion-trigger');
triggerBtn?.addEventListener('click', () => {
  const isExpanded = triggerBtn.getAttribute('aria-expanded') === 'true';
  triggerBtn.setAttribute('aria-expanded', !isExpanded);
});
```

## Key constraints

*   Keyword-to-Keyword Restriction: You cannot animate directly between two keywords (e.g., `min-content` to `max-content`). One end must be fixed length or percentage (e.g., `0` to `auto`).
*   Calc-size Syntax: Inside `calc-size()`, you cannot mix intrinsic keywords in one expression. First argument (basis) defines what `size` represents.
*   Opt-in Requirement: Intrinsic keyword transitions default to disabled (`numeric-only`) for backward compatibility. Apply `interpolate-size: allow-keywords` to element or ancestor. `calc-size()` is per-property override, enabling interpolation whenever used.

## Fallback strategies

Browser support for interpolate-size: Limited availability.
Supported by: Chrome 129 (Sep 2024) and Edge 129 (Sep 2024).
Unsupported in: Firefox and Safari.

Browser support for calc-size(): Limited availability.
Supported by: Chrome 129 (Sep 2024) and Edge 129 (Sep 2024).
Unsupported in: Firefox and Safari.

Both are progressive enhancements. Unsupported browsers jump instantly to target size.

*   Graceful Degradation: Simple `block-size: auto` transitions toggle size instantly; functional but less polished.
*   Manual keyword fallbacks: With `calc-size()`, always provide standard keyword fallback; older browsers discard entire `calc-size()` declaration.

```css
.card {
  block-size: auto; /* Fallback for older browsers */
  block-size: calc-size(auto, size); /* Modern browsers use this */
  transition: block-size 0.3s ease;
}
```
