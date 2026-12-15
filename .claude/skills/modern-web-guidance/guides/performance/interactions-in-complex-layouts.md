# Optimizing Interactions in Complex Layouts

Maintain high frame rates (60FPS) and remove interaction latency during drag-and-drop or heavy mutations in complex, multi-column layouts such as Kanban boards or large data grids.

## Overview

In complex layouts, one small change (dragging card, editing cell) can trigger style and layout calculations that reflow whole page, dropping frames and raising Interaction to Next Paint (INP) latency.

Apply `content-visibility: auto` to self-contained layout regions (such as Kanban columns) to isolate rendering work.

### Mechanism for On-Screen Elements

Understand how `content-visibility: auto` helps already-visible elements:

*  For visible elements, browser does not skip rendering.
*  Benefits come entirely from CSS containments it enforces automatically (layout, style, paint).
*  Containment is boundary: mutations inside cannot affect outside geometry or styles.
## Implementation

### 1. Identify Containment Regions

Apply `content-visibility: auto` to large, self-contained containers representing isolated layout units (e.g., grid columns, board lists).

```css
.board-column {
  /* Apply containment boundaries */
  content-visibility: auto;
  
  /* Mandatory: Provide a placeholder size to prevent layouts shifts.
     For a vertical column, define a reasonable width and height. 
     - 'auto' is optional and enables the browser to remember the actual size
       once rendered. It must be paired with a <length> value to be used for
       the first render.
     - '300px' is the estimated width of this element. This can be any valid
      CSS <length> value. Replace it with the expected width of your
      component.
     - '800px' is the estimated height of this element. This can be any valid
      CSS <length> value. Replace it with the expected height of your
      component.
   */
  contain-intrinsic-size: auto 300px auto 800px;
}
```

### 2. Manage Interactions

Ensure interactions inside column benefit from containment.

```javascript
// Example: Drag and drop item movement
function moveItemToColumn(itemId, columnId) {
  const item = document.getElementById(itemId);
  const column = document.getElementById(columnId);
  
  // The browser will only reflow this specific column, 
  // not the entire board layout!
  column.appendChild(item);
}
```

### Fallback strategies

Baseline status for content-visibility: Newly available. It's been Baseline since 2025-09-15.
Supported by: Chrome 108 (Nov 2022), Edge 108 (Dec 2022), Firefox 130 (Sep 2024), and Safari 26 (Sep 2025).

Property degrades gracefully. In unsupported browsers:
*   Property is ignored; mutations cause global reflow.
*   For similar isolation, apply containment manually:

```css
@supports not (content-visibility: auto) {
  .board-column {
    /* Manual fallback for containment */
    contain: layout style paint;
  }
}
```
