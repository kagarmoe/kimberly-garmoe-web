# Design Token Reactivity

## Background & Overview

Authors often need contextual component design changes. Historically, selectors applied them: many design tokens could be custom properties, but higher-order tokens could only be encoded as a selector pattern (e.g., class name, attribute convention) or JS framework props/context.

**Container style queries** style elements based on an ancestor's computed custom property value, so authors can write meaningful design token values in stylesheets instead of relying on markup or JavaScript.

## How to implement

To implement a reactive design token with a container style query:

1. Set the higher-order design token as a custom property on a container. It need not be registered.
2. Use `@container style()` to query that custom property value.
3. Apply styles to a descendant element within the container.

Keep these points in mind:

- The queried container needs no `container-type` or `container-name`, though `container-name` allows more specific querying.
- The container itself cannot be styled by the container style query.

The following is a basic example of the implementation steps.

```html
<div class="features">
  <div class="card"></div>
  <div class="card"></div>
</div>
<div class="bugs">
  <div class="card"></div>
  <div class="card"></div>
  <div class="card"></div>
  <div class="card"></div>
</div>
```

```css
.features {
  --density: spacious;
}

.bugs {
  --density: compact;
}

@container style(--density: compact) {
  .card {
    padding: 8px;
  }
}

@container style(--density: spacious) {
  .card {
    padding: 24px;
  }
}
```

## Fallback strategies

Container style queries: Newly available, Baseline since 2026-05-19.
Supported: Chrome 111 (Mar 2023), Edge 111 (Mar 2023), Firefox 151 (May 2026), and Safari 18 (Sep 2024).

Until container style queries reach Baseline support, they are NOT RECOMMENDED for core features required across all browsers: fallbacks are not simple to build without losing benefits or adding limitations. For example, if a UI density preference is not core to all experiences, container style queries can implement it without a fallback.

### Using selectors instead

For core features, use a selector approach instead. This example encodes the density design token in markup via a `data-density` attribute instead of a custom property:

```html
<div class="features" data-density="spacious">
  <div class="card"></div>
  <div class="card"></div>
</div>
<div class="bugs" data-density="compact">
  <div class="card"></div>
  <div class="card"></div>
  <div class="card"></div>
  <div class="card"></div>
</div>
```

```css
/* This example uses `:where()` to avoid increasing specificity */
:where([data-density="compact"]) .card {
  padding: var(--card-padding-compact);
}

:where([data-density="spacious"]) .card {
  padding: var(--card-padding-spacious);
}
```

Major limitation: this fallback does not support nested elements with `data-density` set. Selector specificity is identical, so appearance order decides styles (i.e., `[data-density="spacious"]` always takes precedence over `[data-density="compact"]`).

### Using style queries as a progressive enhancement

While NOT RECOMMENDED, to use style queries as progressive enhancement for a core feature, avoid duplication by creating custom properties, then adding style queries after. Use `:where()` on fallback container selectors to avoid increasing specificity.

```css
.card {
  --card-padding-compact: 8px;
  --card-padding-spacious: 24px;
}

:where([data-density="compact"]) .card {
  padding: var(--card-padding-compact);
}

:where([data-density="spacious"]) .card {
  padding: var(--card-padding-spacious);
}

/* Use style queries as a progressive enhancement: same specificity, so order of appearance is used */

@container style(--density: compact) {
  .card {
    padding: var(--card-padding-compact);
  }
}

@container style(--density: spacious) {
  .card {
    padding: var(--card-padding-spacious);
  }
}
```

### Feature-checking with just CSS

To feature-check container style queries and conditionally show UI relying on them, use a style query:

```css
:root {
  --style-queries-supported: check;
}

.density-toggle {
  display: none;
}

@container style(--style-queries-supported) {
  .density-toggle {
    display: revert;
  }
}
```

### Feature-checking with JavaScript

Feature-checking with JavaScript is trickier: the `CSSContainerRule` interface predates container style queries, so it is unreliable. Instead, check the computed value of a known property set with a style query.

This example uses a custom property because it has no visual effect:

```css
:root {
  --style-queries-supported: check;
}

@container style(--style-queries-supported: check) {
  body {
    --style-queries-supported: yes;
  }
}
```

Then check the computed value in JavaScript:

```js
if (getComputedStyle(document.body).getPropertyValue("--style-queries-supported") === "yes") {
  // Use container style queries
} else {
  // Use fallback strategy
}
```
