# Visually Texture Content

## Overview
To apply realistic weathering or texture patterns (e.g., grunge, noise, paper texture), use CSS Masking (`mask-image`) with a repeating texture image. This makes content appear textured by making parts semi-transparent instead of overlaying a texture, for a more realistic physical material look.

## Implementation
To apply a texture pattern:

### Method 1: Using a repeating raster image (Recommended for realistic textures)
This is the most common method for realistic textures.

```css
.weathered-element {
  /* MANDATORY: Use vendor prefix for wider support in older browsers */
  -webkit-mask-image: url('grunge-pattern.png');
  -webkit-mask-repeat: repeat; /* Repeat the pattern to fill the area */
  -webkit-mask-size: 300px; /* Control the scale of the texture */

  /* Standard property for modern browsers */
  mask-image: url('grunge-pattern.png');
  mask-repeat: repeat;
  mask-size: 300px;
}
```

### Method 2: Using CSS Gradients for geometric patterns
Generate patterns with CSS gradients—self-contained, with no external image files.

```css
.patterned-element {
  --checkerboard-gradient: 
    linear-gradient(45deg, #000 25%, transparent 25%), 
    linear-gradient(-45deg, #000 25%, transparent 25%), 
    linear-gradient(45deg, transparent 75%, #000 75%), 
    linear-gradient(-45deg, transparent 75%, #000 75%);

  /* Apply a checkerboard pattern as a mask */
  -webkit-mask-image: var(--checkerboard-gradient);
  -webkit-mask-size: 20px 20px;
  -webkit-mask-position: 0 0, 0 10px, 10px -10px, -10px 0px;
  
  mask-image: var(--checkerboard-gradient);
  mask-size: 20px 20px;
  mask-position: 0 0, 0 10px, 10px -10px, -10px 0px;
}
```

### Alpha vs Luminance Masking Modes

By default, CSS masks use `mask-mode: match-source`, so the browser chooses **alpha channel** (transparency) or **luminance** (brightness) based on source type:

| Mask Source Type | Default Mask Mode | Masking Behavior |
| :--- | :--- | :--- |
| **Inline SVG `<mask>` element** | `luminance` | Opacity follows color brightness. **White** reveals content, **black** hides it, **gray** creates semi-transparency. |
| **Direct Image File** (e.g. PNG, SVG file) | `alpha` | Opacity follows transparency. **Opaque** parts reveal content; **transparent** parts hide it. |
| **CSS Gradient** | `alpha` | Opacity follows transparency. **Opaque** colors (like `black`) reveal content; **transparent** colors hide it. |

> [!NOTE]
> Override the default mask mode with `mask-mode` (e.g., `mask-mode: luminance;` or `mask-mode: alpha;`).

## Fallback strategies
Masks: Widely available, Baseline since 2023-12-07.
Supported: Chrome 120 (Dec 2023), Edge 120 (Dec 2023), Firefox 53 (Apr 2017), and Safari 15.4 (Mar 2022).

If a browser lacks `mask-image` or the prefixed version:
- The element displays without the texture (clean, solid fill).
- Ensure content stays readable without the texture (progressive enhancement).
- Use a background image or overlay as a fallback to simulate the texture, though it will not affect content transparency.

```css
/* Fallback: Use a background image for browsers without mask support */
@supports (not (mask-image: url(x))) and (not (-webkit-mask-image: url(x))) {
  .weathered-element {
    /* Fallback adds texture on top or behind, depending on implementation */
    background-image: url('grunge-pattern.svg');
    background-color: #fff; /* Ensure background is solid if needed */
  }
}
```
