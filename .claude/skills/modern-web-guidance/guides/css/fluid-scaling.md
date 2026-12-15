# Fluid Scaling

## Overview

Fluid scaling adjusts component proportions (font sizes, spacing) to current dimensions. This gives more cohesive design than fixed breakpoints.

Historically, fluid scaling used viewport units (screen size). Modern container query units scale components to parent container instead. Components then look good wherever they are placed, with better isolation and reusability.

## Implementation

### 1. Define a container

To use container query units, define containment context on parent element.

```css
.component-wrapper {
  /* Define the container type. Use 'inline-size' for width-based scaling. */
  /* You can also use 'size' for both width and height, but it requires explicit sizing. */
  container-type: inline-size;
  
  /* Optional: Name the container for specific targeting */
  container-name: fluid-card;
}
```

### 2. Use container query units

Use container query units (`cqi`, `cqb`, etc.) to set sizes relative to container's dimensions.

* `cqi`: 1% of container's inline size (width in horizontal writing modes).
* `cqb`: 1% of container's block size (height in horizontal writing modes).

**Note**: Container units work directly on any property without `@container` query rule. They resolve from nearest ancestor with defined `container-type`.

```css
.component-title {
  /* Scale font size based on container width */
  /* 10cqi means 10% of the container's width */
  font-size: 10cqi;
}

.component-body {
  /* Scale padding based on container width */
  padding: 5cqi;
}
```

### 3. Constrain values with `clamp()`

Use CSS `clamp()` function to prevent sizes from becoming too small or too large. This affects user's ability to zoom or adjust base font size. For accessibility, maximum size must be no more than 2.5 times minimum size.

**DON'T** make container smaller when browser zooms in. Text must resize to 200% of its default size on browser zoom to meet WCAG 1.4.4 Resize Text (Level AA).

```css
.component-title {
  /* Clamp font size between 1rem and 2.5rem, scaling with 5% of container width */
  font-size: clamp(1rem, 5cqi, 2.5rem);
}
```

### Fallback strategies

Baseline for Container queries (size): Widely available since 2023-02-14.
Supported by: Chrome 105 (Sep 2022), Edge 105 (Sep 2022), Firefox 110 (Feb 2023), and Safari 16 (Sep 2022).

If browser does not support container queries, provide fallback with viewport units or standard media queries.

```css
.component-title {
  /* Fallback for browsers that do not support container units */
  font-size: clamp(1rem, 5vw, 2.5rem);
}

@supports (font-size: 1cqi) {
  .component-title {
    /* Use container units where supported */
    font-size: clamp(1rem, 5cqi, 2.5rem);
  }
}
```

This fallback keeps text scaling, but based on screen width, not component width. Test it to verify it works in your use case.
