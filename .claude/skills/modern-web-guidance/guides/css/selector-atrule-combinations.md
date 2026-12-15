# Selector & @-rule Combinations
## The problem
We often combine filtering criteria of other types, e.g. Selectors + media queries, media queries + container queries. E.g., combine `(prefers-color-scheme: dark)` with selector targeting color scheme overrides (e.g. `:root:has(> head > meta[name="color-scheme"][content="dark"])`/`:root.dark`) to apply styles in light/dark mode regardless of how color scheme was set. Naive approach duplicates code:
```css
/* Light mode styles */
.card.featured {
  font-weight: 400;
}

#logo-dark {
  display: none;
}

@media (prefers-color-scheme: dark) {
  /* Dark mode styles */
  :root:not(.light) {
    .card.featured {
      font-weight: 300;
    }

    #logo-dark {
      display: inline;
    }

    #logo {
      display: none;
    }
  }
}

/* Dark mode styles, again */
:root.dark {
  .card.featured {
    font-weight: 300;
  }

  #logo-dark {
    display: inline;
  }

  #logo {
    display: none;
  }
}
```
## What to do instead
Store combined filter result on custom property, then use container style queries for rules based on property. IMPORTANT: Because of how container queries work, this works only if we can set custom property on ancestor of any rules must match.
### 1. Decouple selection logic from applied rules

```css
:root {
  --color-scheme: light;

  @media (prefers-color-scheme: dark) {
    --color-scheme: dark;
  }

  &:has(> head > meta[name="color-scheme"][content="dark"]) {
    --color-scheme: dark;
  }

  &:has(> head > meta[name="color-scheme"][content="light"]) {
    --color-scheme: light;
  }
}
```
### 2. Key on the custom property for applied rules

```css
@container not style(--color-scheme: dark) {
  .card.featured {
    font-weight: 400;
  }

  #logo-dark {
    display: none;
  }
}

@container style(--color-scheme: dark) {
  .card.featured {
    font-weight: 300;
  }

  #logo {
    display: none;
  }
}
```
### 3. OPTIONAL: Utility classes for toggling visibility
A common case toggles visibility based on whether criteria match. Utility classes must beat arbitrary component styles (`!important`), and their shown `display` is unknown, so they cannot use overrides. Gate them with `not style(...)`:
```css
@container not style(--color-scheme: dark) {
  .if-dark {
    display: none !important;
  }
}

@container not style(--color-scheme: light) {
  .if-light {
    display: none !important;
  }
}
```
## Fallbacks
Baseline for Container style queries: Newly available since 2026-05-19. Support: Chrome 111 (Mar 2023), Edge 111 (Mar 2023), Firefox 151 (May 2026), and Safari 18 (Sep 2024). Two fallback types depend on branching criticality and acceptable fallback:
1. For critical branching (all states must work correctly without style queries): Don't use style queries. Use naive approach above, duplicating rules for each state. Utility classes can still be if defined way.
2. For non-critical branching (default state is acceptable): Define base styles outside any `@container` rule, and use style queries only as overrides. This preserves most of approach's spirit; main downside is coupling of values overrides introduce.
```css
#logo-dark {
  display: none;
}

@container style(--color-scheme: dark) {
  #logo-dark {
    display: inline; /* override */
  }

  #logo {
    display: none;
  }
}
```
