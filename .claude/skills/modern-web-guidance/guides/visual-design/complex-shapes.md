# Complex Shapes

## Overview
Use CSS Masking (`mask-image`) to clip elements to complex, free-form shapes like brush strokes or organic textures. `clip-path` suits geometric shapes or vector paths. `mask-image` uses images (PNG with transparency, SVG, or generated images) to define element visible area. It is more expressive: supports semi-transparency, soft edges, and complex textures difficult or impossible with `clip-path`.

## Implementation
To implement complex shapes with CSS masks:

### Using transparency from an image
Use image transparency as mask: opaque parts show, transparent parts hide. Use PNG, SVG, or other transparent image, or generated image like CSS gradient.

```css
.shaped-element {
  /* MANDATORY: Use vendor prefix for wider support in older browsers */
  -webkit-mask-image: url('mask.svg');
  -webkit-mask-size: cover; /* Scale mask to cover element */
  -webkit-mask-repeat: no-repeat; /* Do not tile the mask */

  /* Standard property for modern browsers */
  mask-image: url('mask.svg');
  mask-size: cover;
  mask-repeat: no-repeat;
}
```

### Using an SVG element in HTML
Reference `<mask>` element in inline page SVG. Use `maskContentUnits="objectBoundingBox"` to scale mask automatically with element size. Browser treats mask coordinates as fractions from `0` to `1` (like `0.5` for 50%), not absolute pixels.

> **Luminance vs. Alpha Masking**: By default, SVG masks use **luminance** (brightness) for opacity: white reveals, black hides, gray creates semi-transparency. To use **alpha channel** (transparency) instead, set `mask-type: alpha;` in CSS or `mask-type="alpha"` on SVG `<mask>` element.

```html
<!-- White areas reveal content, gray creates semi-transparency, black or transparent hides it -->
<svg width="0" height="0">
  <defs>
    <!-- objectBoundingBox scales mask coordinates (0 to 1) with the element's size -->
    <mask id="custom-shape" maskContentUnits="objectBoundingBox">
      <!-- Use white shapes to define fully opaque areas -->
      <circle cx="0.5" cy="0.5" r="0.5" fill="white" />
      <!-- Use gray shapes to define semi-transparent/faded areas -->
      <circle cx="0.5" cy="0.5" r="0.25" fill="gray" />
    </mask>
  </defs>
</svg>

<div class="masked-content">
  <!-- Content to be masked -->
</div>

<style>
.masked-content {
  /* Reference the SVG mask ID */
  -webkit-mask-image: url(#custom-shape);
  mask-image: url(#custom-shape);
}
</style>
```

### Fallback strategies
Baseline status for Masks: Widely available. It's been Baseline since 2023-12-07.
Supported by: Chrome 120 (Dec 2023), Edge 120 (Dec 2023), Firefox 53 (Apr 2017), and Safari 15.4 (Mar 2022).

If browser lacks `mask-image` or prefixed version:
- Element is not clipped and displays as normal rectangle.
- Ensure content stays readable and layout does not break without mask (progressive enhancement).
- Optionally, use feature detection to provide simpler `clip-path` fallback shape.

```css
/* Fallback for browsers that do not support masking */
@supports (not (mask-image: url(x))) and (not (-webkit-mask-image: url(x))) {
  .shaped-element {
    /* Use a simple rounded rectangle as fallback */
    clip-path: inset(5% round 15px);
  }
}
```
