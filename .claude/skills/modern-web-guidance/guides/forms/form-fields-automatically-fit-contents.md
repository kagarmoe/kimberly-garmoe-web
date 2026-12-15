# Form Fields Automatically Fit Contents

By default, `<input>`, `<textarea>`, and `<select>` have fixed dimensions regardless of entered or selected content.

To let them shrink or grow to fit content (including placeholders), use `field-sizing: content`.

### Auto-sizing form controls

`field-sizing: content` on inputs, selects, or textareas resizes them as the user types or selects options. Account for inherited styling, layout defaults, and min/max constraints for robustness.

Set both `min-inline-size` (`min-width`) and `max-inline-size` (`max-width`) with `field-sizing: content` on text inputs: the minimum prevents collapse to zero width when empty (unclickable), and the maximum prevents indefinite expansion breaking layout.

Horizontal textarea auto-sizing jars UX: a long placeholder shrinks horizontally when typing one character. Apply an explicit width (e.g. `width: 100%`) to keep horizontal width stable while auto-sizing vertically as content wraps.

Set `max-inline-size` (or `max-width`) on `<select>` elements with `field-sizing: content` so extremely long selected options do not break layout.

```css
/* Applies horizontal auto-sizing to inputs */
input {
  /* Instructs the element to size itself to fit its content */
  field-sizing: content;

  /* Reset explicit width if inherited from global styles */
  width: auto;

  /* Prevents the input from collapsing and disappearing when empty */
  min-inline-size: 15ch;

  /* Prevents infinite horizontal growth */
  max-inline-size: 50ch;
}

textarea {
  /* Instructs the element to size itself to fit its content */
  field-sizing: content;

  /* Reset explicit height if inherited from global styles */
  height: auto;

  /* Use a fixed width to prevent jarring horizontal shifts when replacing a long placeholder */
  width: 50ch; /* or 100% depending on your layout */

  /* Sets a reasonable minimum height (e.g., 3 lines) for empty textareas */
  min-block-size: 3lh;

  /* Prevents infinite vertical growth. Once a textarea hits this */
  /* height, it will stop growing and show a vertical scrollbar. */
  max-block-size: 10lh;
}

select {
  /* Sizes the select element to fit the active option only */
  field-sizing: content;

  /* Prevents the dropdown from expanding infinitely and breaking the layout */
  max-inline-size: 50ch;
}
```

IMPORTANT: Explicit `width` and `height` override `field-sizing: content`. If global CSS sets inputs, selects, or textareas to `width: 100%`, reset them to `width: auto` (or `fit-content`) on `field-sizing: content` elements. Also set `height: auto` on textareas if a global fixed height exists.

IMPORTANT: Grid and Flexbox stretch children to fill space. If a `field-sizing: content` control will not shrink, check container alignment and apply `align-self: start` or `justify-self: start`.

### Fallback strategies

Baseline status for field-sizing: Newly available. It's been Baseline since 2026-06-16.
Supported by: Chrome 123 (Mar 2024), Edge 123 (Mar 2024), Firefox 152 (Jun 2026), and Safari 26.2 (Dec 2025).

Treat `field-sizing` as progressive enhancement. Unsupported browsers use fixed sizing with standard scrolling for overflow.

If dynamically growing fields are absolutely required in older browsers, use feature detection and a complex fallback. The most robust textarea fallback uses CSS Grid: a hidden pseudo-element mirrors input in real time, forcing the grid container and textarea to expand.

```html
<!-- The textarea is wrapped in a container that will mirror its value -->
<div class="growable-textarea" data-replicated-value="">
  <textarea></textarea>
</div>
```

```javascript
// Only attach the fallback event listeners if field-sizing is unsupported
if (!CSS.supports('field-sizing', 'content')) {
  document.querySelectorAll('.growable-textarea > textarea').forEach(textarea => {
    textarea.addEventListener('input', () => {
      textarea.parentNode.dataset.replicatedValue = textarea.value;
    });
  });
}
```

```css
/* Only apply the fallback if field-sizing is NOT supported */
@supports not (field-sizing: content) {
  .growable-textarea {
    display: grid;
  }

  /* The pseudo-element and textarea must share the exact same cell, font, and padding */
  .growable-textarea::after,
  .growable-textarea > textarea {
    grid-area: 1 / 1 / 2 / 2;
    font: inherit;
    padding: 0.5rem;
    border: 1px solid #999;
  }

  /* The pseudo-element renders the copied text invisibly to stretch the grid */
  .growable-textarea::after {
    /* The space is necessary for trailing empty lines to be rendered */
    content: attr(data-replicated-value) " ";
    white-space: pre-wrap;
    visibility: hidden;
  }

  .growable-textarea > textarea {
    resize: none;
    overflow: hidden;
  }
}
```

Duplicating styles and syncing state across DOM nodes for every control is complex. For most apps, rely on the default fixed-input fallback unless dynamic sizing is critical to UX.
