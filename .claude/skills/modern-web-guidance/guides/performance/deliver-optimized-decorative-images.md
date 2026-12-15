# Deliver Optimized Decorative Images

Use the `image-set()` CSS function to give the browser multiple options for one background or mask image. Specify modern formats (such as AVIF or WebP) with resolutions (such as `1x` and `2x`). The browser selects the smallest compatible image with the needed pixel density.

CAUTION: If the image is likely the Largest Contentful Paint (LCP) element (e.g. a large hero banner), note that the browser preload scanner cannot find images referenced in CSS via image-set(). This can delay loading and harm LCP. For LCP candidates, consider a standard HTML `<img>` or `<picture>` tag. Alternatively, preload with `<link rel=preload>` and a `media` attribute.

### Implementation

Use `image-set()` anywhere CSS expects an `<image>` value, most commonly `background-image`, `content`, or `mask-image`. Providing both format via `type()` and resolution (such as `1x` or `2x`) gives the best results. Both arguments are optional. 

```css
.gallery-item {
  /* Provide multiple resolutions and formats using image-set() */
  /* MANDATORY: Always order your formats from most optimized (AVIF) to least optimized (JPEG/PNG). 
     The browser will stop at the first supported format. */
  background-image: image-set(
    url("gallery.avif") type("image/avif") 1x,
    url("gallery-2x.avif") type("image/avif") 2x,
    url("gallery.webp") type("image/webp") 1x,
    url("gallery-2x.webp") type("image/webp") 2x,
    url("gallery.jpg") type("image/jpeg") 1x,
    url("gallery-2x.jpg") type("image/jpeg") 2x
  );
  
  /* Standard decorative properties */
  background-size: cover;
  background-position: center;
}
```

### Fallback strategies

image-set(): Widely available (Baseline 2023-09-18). Chrome 113 (May 2023), Edge 113 (May 2023), Firefox 89 (Jun 2021), Safari 17 (Sep 2023).

For older browsers without `image-set()`, you MUST put a standard image declaration before the `image-set()` rule. CSS cascading makes this work: browsers ignore unsupported rules.

```css
.gallery-item {
  /* MANDATORY: Fallback for browsers that do not support image-set() */
  background-image: url("gallery.jpg");
  
  /* Modern browsers will apply this and override the fallback */
  background-image: image-set(
    url("gallery.avif") type("image/avif") 1x,
    url("gallery-2x.avif") type("image/avif") 2x,
    url("gallery.jpg") type("image/jpeg") 1x,
    url("gallery-2x.jpg") type("image/jpeg") 2x
  );
}
```

