# Content Based Styling

Historically, content-based layouts needed JavaScript or HTML templating logic to inject modifier classes (such as `.card--has-image` or `.card--text-only`).

The `:has()` pseudo-class removes this need. It acts as a parent selector and styles a container conditionally based on the presence or absence of specific descendants.

With `:has()`, define distinct layout variants in CSS from actual DOM content. Combine it with `:not()` to target the *absence* of content and define default layouts.

### Implementing content-based container styling

MANDATORY: Use the `:has()` selector on the container element to detect specific child content.

To build a component that changes layout by content:

1. Define the default styling: Apply base layout styles to the container (e.g. a simple single-column stack).
2. Apply content-based overrides: Target the container with `:has([child-selector])` and apply the new layout styles when that content is present (e.g. a multi-column grid).

*Example: A card component that switches to a side-by-side layout if an image is present.*

```css
/* 1. Define the default state on the component container */
/* This applies when there is NO image */
.article-card {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1.5rem;
  border: 1px solid #ccc;
  border-radius: 8px;
}

/* 2. Apply styles when a specific child element is present */
/* MANDATORY: Target the container and use :has() to check for the descendant */
.article-card:has(img) {
  /* Change the layout to a row if an image exists */
  flex-direction: row;
  align-items: center;
}

/* Optional: Style the image itself (no :has() needed here) */
.article-card img {
  width: 150px;
  height: auto;
  border-radius: 4px;
}

/* You can also combine :has() and :not() to explicitly target the ABSENCE of content */
/* This selects a card that DOES NOT have an image */
.article-card:not(:has(img)) {
  /* E.g., apply a different background color for text-only cards */
  background-color: #f9f9f9;
}
```
```html
<!-- Assume an <h1> precedes these components in the document layout -->
<!-- A card WITH an image (will use row layout) -->
<article class="article-card">
  <img src="thumbnail.jpg" alt="Article thumbnail" />
  <div class="content">
    <h2>Card With Image</h2>
    <p>This card lays out its content horizontally.</p>
  </div>
</article>

<!-- A card WITHOUT an image (will use default column layout) -->
<article class="article-card">
  <div class="content">
    <h2>Text-Only Card</h2>
    <p>This card lays out its content vertically, and gets its background color from the :not(:has()) rule.</p>
  </div>
</article>
```

Performance tip: With `:has()`, scope the selector to the most specific component container possible (such as `.article-card`). Avoid high-level anchors such as `body:has(img)` for localized style changes; broad `:has()` queries can trigger more layout recalculations.

### Fallback strategies

:has(): Widely available (Baseline 2023-12-19). Chrome 105 (Sep 2022), Edge 105 (Sep 2022), Firefox 121 (Dec 2023), Safari 15.4 (Mar 2022).

If the content-based layout is critical to user experience or page design, provide a fallback for browsers without `:has()`. For decorative effects only, `:has()` works as a progressive enhancement without a fallback.

MANDATORY: For critical layouts, use `@supports not selector(:has(*))` in CSS to define a traditional class-based fallback (e.g. `.has-image`).

Unlike state-based styling, content presence is known at render time. The most robust fallback is for your server-side templating engine (or static site generator) to inject a class such as `.has-image` on the container when the child element (such as an image) is in the data.

If server-side rendering is unavailable, use a small script with `CSS.supports()` to detect content and add the class on load or after dynamic content injection.

```css
/* Fallback CSS for older browsers */
/* We check if the browser DOES NOT support the :has() selector */
@supports not selector(:has(*)) {
  /* Define a traditional modifier class that applies the exact same layout overrides */
  .article-card.has-image {
    flex-direction: row;
    align-items: center;
  }
  
  .article-card:not(.has-image) {
    background-color: #f9f9f9;
  }
}
```
```javascript
/* Fallback JavaScript for older browsers (if not using SSR to add the class) */
/* Check for support before running the script to avoid unnecessary work in modern browsers */
if (!CSS.supports('selector(:has(*))')) {
  // Find all components that need checking
  const cards = document.querySelectorAll('.article-card');
  
  cards.forEach(card => {
    // If the critical content exists, manually add the fallback class
    if (card.querySelector('img')) {
      card.classList.add('has-image');
    }
  });
}
```

