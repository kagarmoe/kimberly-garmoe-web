# Overflow Clipping Control

`overflow: hidden` almost always clips content strictly at the padding-box. `overflow: clip` with `overflow-clip-margin` gives fine-grained layout control across block containers.

Use them to set exactly where clipping occurs. Align the boundary with inner box-model edges, or extend it beyond the element box by a specified offset (a safety margin). This removes the legacy need for wrapper containers with padding and negative margins to render visual effects (such as prominent child shadows) unclipped.

Replaced elements (`<img>`, `<video>`, `<canvas>`, etc.) default to `overflow: clip` and `overflow-clip-margin: content-box`, containing images using `object-fit` or `border-radius`. 

## How to Implement

1. Apply `overflow: clip`: Enable `overflow: clip` on the target element. It is mandatory on block layout containers for `overflow-clip-margin` to work. If `overflow` is `hidden`, `auto`, or `scroll`, the browser ignores `overflow-clip-margin`. `overflow: clip` prevents all scrolling (user-initiated and programmatic via JavaScript).
2. Align to a Box-Edge: Use keywords to align the clipping boundary with inner box-model edges:
   - `content-box`: Clips where the content area begins, leaving the padding area clean. Content stops at the padding edge. Good for nested layout modules.
   - `padding-box` (Default): Clips at the inner border edge.
   - `border-box`: Clips at the outer border edge, so content can sit under or partly overlap a translucent border.
3. Define a Specified Offset (The Bleed): Give a length (e.g. `15px` or `5px`) to create a safety zone before clipping. Prominent child shadows render unclipped past the boundary without expanding layout geometry.
4. Combine Box-Edge and Offset: Specify both a box edge and a length offset (e.g. `content-box 15px`) to offset from a specific edge.

## Example Code

These examples show dynamic container layout controls: automatic inner content curve nesting, child shadow protection, and progressive enhancement fallbacks.

### Block Containers: Nested Rounded Curves

* Apply `overflow-clip-margin: content-box` to a parent container with rounded corners and custom padding.
* Apply similar rounded corners to inner child media and footer components along the concentric inner content box boundary. This solves awkward nesting curves without custom `calc()` logic.

```html
<div class="nested-curve-parent">
  <img src="avatar.jpg" alt="Nested Curve Demo">
  <div class="nested-curve-footer">Card Footer</div>
</div>
```
```css
/**
 * Standard block layout container with outer corner radii and padding.
 * Keeps base level 1 fallback clipping roughly at the inner padding box.
 */
.nested-curve-parent {
  /* Level 1 Fallback: clips child roughly at the padding box */
  overflow: hidden;
}

/* Inner footer component with 12px rounded to visually demonstrate automatic concentric corner clipping */
.nested-curve-footer {
  background: #111;
  color: #fff;
}

@supports (overflow-clip-margin: content-box) {
  .nested-curve-parent {
    /* MANDATORY: overflow: clip is required on non-replaced elements */
    overflow: clip;
    /* Automatically curves clipping edge to match inner content-box radius */
    overflow-clip-margin: content-box;
  }
}
```

### Block Containers: Child Element Shadow Bleed

* Apply `overflow: clip` and set an extended `overflow-clip-margin` offset. This creates a safety zone so the child shadow renders unclipped outside the parent without changing layout geometry. Without it, the parent boundary clips the child shadow.

```html
<div class="safety-zone-parent">
  <h4>Clipped Container</h4>
  <p>Inner content boundaries safely contained.</p>
  <!-- Child button element positioned inside with a prominent shadow -->
  <button class="demo-glowing-btn">Submit</button>
</div>
```
```css
/**
 * Standard block layout container clipping inner content.
 * Base fallback uses overflow: hidden, which abruptly slices child element shadows.
 */
.safety-zone-parent {
  /* Level 1 Fallback: clips overflowing content but truncates child shadows */
  overflow: hidden;
}

/* Child button element positioned inside with an expanded shadow */
.demo-glowing-btn {
  display: block;
  box-shadow: 0 8px 13px rgba(229, 46, 113, 0.7);
}

@supports (overflow-clip-margin: 15px) {
  .safety-zone-parent {
    overflow: clip;
    /* Establishes a visible safety zone allowing child element shadows to render safely outside */
    overflow-clip-margin: 15px;
  }
}
```

## Strategic Implementation & Best Practices

- DO apply `overflow: clip` on target elements when using `overflow-clip-margin`. `overflow` strictly `clip` is mandatory on standard block layout containers to enable custom or inner curved clip margins.
- DO set `overflow-clip-margin: content-box` on padded containers with rounded corners. This clips unrounded internal child elements into nested border curves automatically, without manual padding subtraction.
- DO set `overflow-clip-margin` with a length offset for external visual effects (such as `filter: drop-shadow()`). This prevents sharp truncation without changing layout geometry.
- DO NOT apply `overflow: clip` if the container needs programmatic scroll control via JavaScript or is the immediate layout context for `position: sticky` elements. `clip` fully disables scrolling.

## Fallback Strategies

overflow: clip: Widely available (Baseline 2022-09-12). Chrome 90 (Apr 2021), Edge 90 (Apr 2021), Firefox 81 (Sep 2020), Safari 16 (Sep 2022).

overflow-clip-margin: Limited availability. Firefox 148 (Feb 2026). Unsupported: Chrome, Edge, Safari.

Without native `overflow: clip` or `overflow-clip-margin`, choose the fallback by visual intent:
- Use `overflow: hidden` as the base experience to keep core boundaries.
- Use `overflow: visible` where drop-shadows or external corner badges must not be truncated.

### Complete Progressive Enhancement Fallback Implementation

```html
<!-- 1. Nested rounded edges fallback -->
<div class="demo-container-fallback">
  <img src="example.jpg" alt="Nested Curve Fallback">
  <div class="demo-footer-fallback">Footer</div>
</div>

<!-- 2. Child element shadow bleed fallback -->
<div class="demo-safety-parent">
  <h4>Container</h4>
  <p>Inner boundaries contained.</p>
  <button class="demo-glowing-btn">Submit</button>
</div>
```
```css
/**
 * 1. Block Container Nested Curves Fallback
 * Keeps base level 1 fallback clipping roughly at the inner padding box.
 */
.demo-container-fallback {  
  /* Level 1 Fallback: clip child roughly at padding box */
  overflow: hidden;
}

.demo-container-fallback img {
  object-fit: cover;
  display: block;
}

@supports (overflow-clip-margin: content-box) {
  .demo-container-fallback {
    overflow: clip;
    overflow-clip-margin: content-box;
  }
}

/**
 * 2. Child Element Shadow Bleed Fallback
 * Base fallback clips content using overflow: hidden, abruptly truncating child element shadows.
 */
.demo-safety-parent {  
  /* Level 1 Fallback */
  overflow: hidden;
}

.demo-glowing-btn {
  display: block;
  width: 100%;
  padding: 6px 12px;
  background: #e52e71;
  box-shadow: 0 8px 13px rgba(229, 46, 113, 0.65);
}

@supports (overflow-clip-margin: 15px) {
  .demo-safety-parent {
    overflow: clip;
    overflow-clip-margin: 15px;
  }
}
```

