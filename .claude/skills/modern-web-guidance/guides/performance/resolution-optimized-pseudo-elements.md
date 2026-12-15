# Resolution Optimized Pseudo Elements

Use resolution-optimized images in CSS pseudo-elements (`::before` or `::after`) to add decorative icons or graphics without extra DOM nodes.Combine pseudo-elements with `image-set()` to give the browser multiple formats (such as AVIF or WebP) and resolutions (such as `1x` and `2x`). The browser chooses the best image for device capabilities.

### Implementation

Use `image-set()` in a pseudo-element's `content` property, or in `background-image` (with `content: ""`). Providing both format via `type()` and resolution (such as `1x` or `2x`) gives the best results. Both arguments are optional.

```css
.icon-button::before {
  /* Using image-set directly in the content property */
  /* MANDATORY: Always order your formats from most optimized (AVIF) to least optimized (JPEG/PNG). 
     The browser will stop at the first supported format. */
  content: image-set(
    url("icon.avif") type("image/avif") 1x,
    url("icon-2x.avif") type("image/avif") 2x,
    url("icon.webp") type("image/webp") 1x,
    url("icon-2x.webp") type("image/webp") 2x,
    url("icon.png") type("image/png") 1x,
    url("icon-2x.png") type("image/png") 2x
  );
  
  display: inline-block;
  margin-right: 8px;
  vertical-align: middle;
}
```

### Fallback strategies

image-set(): Widely available (Baseline 2023-09-18). Chrome 113 (May 2023), Edge 113 (May 2023), Firefox 89 (Jun 2021), Safari 17 (Sep 2023).

For older browsers without `image-set()`, you MUST put a standard image declaration before the `image-set()` rule. CSS cascading makes this work: browsers ignore unsupported rules.

```css
.icon-button::before {
  /* MANDATORY: Fallback for browsers that do not support image-set() */
  content: url("icon.png");
  
  /* Modern browsers will apply this and override the fallback */
  content: image-set(
    url("icon.avif") type("image/avif") 1x,
    url("icon-2x.avif") type("image/avif") 2x,
    url("icon.png") type("image/png") 1x,
    url("icon-2x.png") type("image/png") 2x
  );
}
```

