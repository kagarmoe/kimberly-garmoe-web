# Faster SPA View Transitions via State Caching

Enable instant navigation between views in Single-Page Application (SPA) by caching rendered state of inactive views instead of destroying them.

## Overview

Traditionally, navigating between tabs or views in SPA destroys or hides (`display: none`) old view.

With `content-visibility: hidden` on inactive views, browser removes contents from layout flow and stops painting but *retains* cached rendering state in memory. Returning to view restores nearly instantly.

### The CPU vs. RAM Trade-off

This gives large performance gains but adds trade-off:

*   CPU Savings: Massive. Browser skips layout and paint passes for hidden views.
*   RAM Cost: High. Browser keeps all DOM nodes, event listeners, and state in memory.

#### When This Trade-off Becomes Dangerous

*   DO use this for simple applications with small, predictable number of views (e.g., 3-to-5 tabbed interface).
*   DO NOT unconditionally cache every view in highly dynamic applications with dozens of unique reports or infinite dynamic routes. Severe memory bloat can crash browser on low-end devices.
*   MANDATORY: In highly dynamic applications, implement eviction strategy (like Least Recently Used cache) to destroy old views at memory threshold.

## Implementation

### 1. Configure View Containers

Set `content-visibility: hidden` on inactive views.

> [!NOTE]
> `content-visibility: hidden` hides element's *contents*, but element stays styled and visible; browser still paints its background, borders, padding, and margins.

```css
.spa-view.inactive {
  /* MANDATORY: Use hidden to cache the rendering state of inactive views */
  content-visibility: hidden;
  
  /* Optional: Prevent hidden views from taking up physical space in layout flow */
  position: absolute;
}
```

### 2. Manage Focus

When swapping views, manage keyboard focus for accessibility; use `inert` so hidden interface elements leave keyboard tab order.

```javascript
function switchToView(viewId) {
  // Hide all views
  document.querySelectorAll('.spa-view').forEach(view => {
    view.classList.add('inactive');
    view.setAttribute('aria-hidden', 'true');
    view.setAttribute('inert', 'inert');
  });
  
  // Show the target view
  const activeView = document.getElementById(viewId);
  activeView.classList.remove('inactive');
  activeView.setAttribute('aria-hidden', 'false');
  activeView.removeAttribute('inert');
  
  // MANDATORY: Move focus to the new view to ensure a logical tab-order
  activeView.focus();
}
```

### Fallback strategies

Baseline status for content-visibility: Newly available. It's been Baseline since 2025-09-15.
Supported by: Chrome 108 (Nov 2022), Edge 108 (Dec 2022), Firefox 130 (Sep 2024), and Safari 26 (Sep 2025).

`content-visibility` degrades gracefully. In unsupported browsers:
*   Property is ignored.
*   To stop all views rendering at once, provide `display: none` CSS fallback:

```css
@supports not (content-visibility: hidden) {
  .spa-view.inactive {
    display: none;
  }
}
```
