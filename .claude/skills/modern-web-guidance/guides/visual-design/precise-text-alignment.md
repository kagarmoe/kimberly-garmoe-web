# Precise Text Alignment

## The Problem

Browsers add extra whitespace above and below text for line-height and font metrics (ascenders, descenders).
Common issues:
- Misaligned Icons: Text looks lower or higher than adjacent icon even with `align-items: center`.
- Inaccurate Padding: button with `padding: 12px` visually has more space on top or bottom from internal leading.
- Flush Alignment: Aligning capital's top exactly with container or adjacent image top needs "magic number" negative margins.

## The Solution

`text-box-trim` and `text-box-edge` (shorthand `text-box`) trim internal leading by font metrics. Trimming text box to cap-height (top of capital letters) and alphabetic baseline (bottom of most letters) makes element's bounding box match visual content.

### Implementation Strategy

1. MANDATORY: Apply `text-box-trim: trim-both` (or `text-box`) to element containing text.
2. MANDATORY: Specify trimming metrics with `text-box-edge`. For most UI alignment, use `cap alphabetic`.
3. DO use this for visual vertical centering in flex or grid containers.
4. DO use it so CSS `padding` values match visual gap between text and container edge.
5. DO NOT use it on long-form body text where line-spacing aids readability. Use it for headings, buttons, and UI labels.

## Implementation Guide

### Use case 1: Trim internal leading for badges

When padding must hug text exactly, use `text-box: trim-both cap alphabetic`.
```css
.badge {
  padding: 10px;
  background: hotpink;
  border-radius: 10px;
  /* 
    Trims the top to the cap-height and 
    the bottom to the alphabetic baseline.
  */
  text-box: trim-both cap alphabetic;
}
```

### Use case 2: Center text with icons

Trimming box makes layout engine use visible letter height for alignment.

```css
.button {
  display: inline-flex;
  align-items: center;
  gap: 8px; 
}
/* 
  text-box does NOT inherit, and must be applied directly to the text element.
*/
.button-text{
  /* 
    The flex container now centers against the 
    visible letters, not the invisible font box.
  */
  text-box: trim-both cap alphabetic;
}
```

### Use case 3: Align text flush with top edges

To align heading with top of adjacent image or decorative element, use `trim-start cap alphabetic`. End is not trimmed, but end edge must be defined.

```css
.hero {
  display: flex;
  align-items: flex-start;
}

h1 {
  /* MANDATORY: The bottom edge must also be defined, even though only the top is trimmed. */
  text-box: trim-start cap alphabetic;
}
```

## Best Practices

- DO use `text-box` shorthand for conciseness: `text-box: <trim-direction> <edges>`.
- DO specify both edges, even when trimming one (unless using default `text` edge).
- DO combine with `line-height` for controlled spacing. Trimming removes leading before first and last lines, but `line-height` still sets multi-line distance.
- DO NOT apply to every element. Use it only where precision alignment is required.

### Fallback strategies

Browser support for text-box: Limited availability.
Supported by: Chrome 133 (Feb 2025), Edge 133 (Feb 2025), and Safari 18.2 (Dec 2024).
Unsupported in: Firefox.

`text-box` is progressive enhancement. Unsupported browsers render default leading. Layout remains functional, slightly less precise. No special fallback is required; older browsers safely ignore properties.

## Other Considerations

1. Font Metrics: Fonts differ in internal metrics. `cap alphabetic` is reliable default, but some fonts or cases may need `ex` (x-height) for better lowercase alignment.
2. Multi-line Text: Trimming applies to first and last lines. Internal lines are unaffected.
