# Defer rendering heavy content

Pages with extensive content—infinite scrolls, complex dashboards, dense articles—can suffer slow initial rendering and sluggish interactions. Web technologies defer offscreen rendering work, improving performance without breaking accessibility or expectations.

Use CSS `content-visibility` and HTML `hidden="until-found"`. Both aid performance but serve distinct use cases.

## When to use which

| Scenario / Example | Feature Applied | Performance Benefit |
| :--- | :--- | :--- |
| **1. Below the fold** (Delay initial load) | **`content-visibility: auto`** | Browser offloads layout/paint until the container scrolls near view, keeping page load frictionless. |
| **2. Toggle State** (Fast view switching) | **`content-visibility: hidden`** | Skips layout for hidden divs while preserving style containment state, allowing instant toggling without structural shifts (better than `display: none`). |
| **3. Searchable & Deferred** (Collapsible disclosures) | **`hidden="until-found"`** | For combining rendering performance with find-in-page accessibility, see `search-hidden-content` (via `npx -y modern-web-guidance@latest retrieve "search-hidden-content"`). |

## How to implement `content-visibility: auto`

### Choosing off-screen content

MANDATORY: Carefully identify elements that receive `content-visibility: auto`.
- **DO** target large, self-contained layout blocks strictly **below the initial fold** (e.g., infinite-feed cards, trailing comments, bottom-heavy sections).
- **DO NOT** apply this to initial above-the-fold viewport elements. It forces the browser to evaluate visibility boundaries before rendering, paradoxically delaying critical load.
- DO target elements with deep or complex internal DOM structures to maximize rendering cost savings.

### Implementation steps

1. MANDATORY: Identify heavy sections confirmed off-screen on initial load.
2. MANDATORY: Apply `content-visibility: auto` to each off-screen element.
3. MANDATORY: Provide an estimated layout structure size with `contain-intrinsic-size` on each element.

### How to use `contain-intrinsic-size`

**MANDATORY**: Pair `content-visibility: auto` with `contain-intrinsic-size`, or the browser collapses the element to 0px height off-screen, causing severe layout shifting and scrollbar jumping on scroll.

The `contain-intrinsic-size` shorthand acts as a placeholder dimension. `auto` lets the browser "remember" the rendered size and use it over the placeholder when off-screen again.

### Example code

```css
/* DO ONLY apply this class to items OUTSIDE the initial layout viewport */
.heavy-section-deferred {
  /* MANDATORY: Skips rendering calculations when off-screen */
  content-visibility: auto;
  
  /* Mandatory: Provide an estimated size to prevent layouts shifts.
    - 'auto' is optional and enables the browser to remember the actual size
      once rendered. It must be paired with a <length> value to be used for
      the first render.
    - 'none' tells the browser not to apply any intrinsic width to this element.
      It can be used for either the height or the width value.
    - '150px' is the estimated height of this element. This can be any valid
      CSS <length> value.
   */
  contain-intrinsic-size: auto none auto 150px; 
}
```

## How to implement `content-visibility: hidden`

1. Identify heavy sections: Locate initially hidden layout blocks (e.g., extra rows in a large data table).
2. Apply CSS: Add `content-visibility: hidden` to the element.
3. Reveal the element: To reveal it, change `content-visibility` to `visible` or `auto`.

### Example code

```css
.cached-view {
  /* Hides content but caches rendering state */
  content-visibility: hidden;
}

.cached-view.is-active {
  content-visibility: visible;
}
```

Because `content-visibility: hidden` excludes the element and children from the accessibility tree and find-in-page, **DO NOT** use it if content must remain discoverable while hidden. For hidden content searchable via native Find-in-page, use `hidden="until-found"` as in `search-hidden-content` (via `npx -y modern-web-guidance@latest retrieve "search-hidden-content"`).

## Best Practices

- DO use `contain-intrinsic-size` with `content-visibility: auto`. Without it, height recalculations on scroll cause viewport layout jumping or visual glitches.
- DO NOT apply `content-visibility: auto` to elements inside the initial fold viewport; this delays critical page rendering.
- **MANDATORY Accessibility Verification**: With `content-visibility: auto`, MUST verify sequential keyboard reachability. In some assistive technology configurations, off-screen nodes are excluded from the accessibility tree or sequential navigation until focus moves inside. Test linear keyboard navigation across off-screen boundaries.

## Fallback strategies

### `content-visibility` fallback

content-visibility: Newly available, Baseline since 2025-09-15.
Supported: Chrome 108 (Nov 2022), Edge 108 (Dec 2022), Firefox 130 (Sep 2024), and Safari 26 (Sep 2025).

Unsupported browsers ignore `content-visibility`. `content-visibility: auto` usually needs no fallback, though gains are lost. `content-visibility: hidden` elements stay visible. Use feature detection for a fallback.

```css
/* Default for everyone */
.inactive {
  display: none;
}

/* Modern Browsers only */
@supports (content-visibility: hidden) {
 .inactive {
    display: block; /* Turn the layout box back on */
    content-visibility: hidden;
  }
}
```
