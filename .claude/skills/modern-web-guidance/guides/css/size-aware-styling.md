# Size Aware Styling
## Overview
Size-aware styling adapts component layout/appearance to available space, not screen size. Useful for cards/nav bars in other layout areas (narrow sidebar, wide main area). Container queries make components modular: No must know component location/write complex media queries per layout.
## Implementation
### 1. Define the container
MANDATORY: First identify container element to measure for browser.
```css
.card-container {
  /* Define the container type. Use 'inline-size' for width-based queries. */
  /* You can also use 'size' for both width and height, but it requires explicit sizing. */
  container-type: inline-size;
}
```
### 2. Apply styles based on container size
Use `@container` to apply styles when container reaches a size threshold.
```css
/* Default styles for small containers (stacked layout) */
.card {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

/* Styles for larger containers (side-by-side layout) */
/* This triggers when the container is wider than 400px */
@container (min-width: 400px) {
  .card {
    flex-direction: row;
    align-items: center;
  }
  
  .card-image {
    width: 150px;
    height: 150px;
  }
}
```
### 3. Conditionally show content
Use container queries to hide/show extra details when more room exists.
```css
.card-details {
  /* Hide extra details by default in small spaces */
  display: none;
}

@container (min-width: 600px) {
  .card-details {
    /* Show details when there is plenty of room */
    display: block;
  }
}
```
### Fallback strategies
Baseline for Container queries (size): Widely available since 2023-02-14. Support: Chrome 105 (Sep 2022), Edge 105 (Sep 2022), Firefox 110 (Feb 2023), and Safari 16 (Sep 2022). Without container queries, use a safe default layout (like stacked vertical) and enhance progressively with media queries if screen size lets.
```css
/* Default safe stacked layout */
.card {
  display: flex;
  flex-direction: column;
}

/* Fallback using media queries for older browsers */
@media (min-width: 600px) {
  .card {
    flex-direction: row;
  }
}

/* Overwrite with container queries where supported */
@supports (container-type: inline-size) {
  @media (min-width: 600px) {
    .card {
      /* Reset media query fallback if needed, or let container query handle it */
      flex-direction: column;
    }
  }
  
  @container (min-width: 400px) {
    .card {
      flex-direction: row;
    }
  }
}
```
This keeps older browsers usable, even without perfect adaptation to every container width.