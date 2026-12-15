# Optimize preload priority

`<link rel="preload">` tells the browser a resource is needed soon. Preloads inherit the default priority for the resource type, which is low for images. Use `fetchpriority` to refine this relative priority, especially to preload images at high priority so they start earlier and get more bandwidth.

## How to implement

1. Identify preload candidates: Find resources essential to page appearance that the browser doesn't discover early (e.g., video poster images or CSS background images).
2. Elevate critical image preloads: For the LCP image or other critical images not prioritized by default, use `<link rel="preload" fetchpriority="high">` to prioritize them above other preloads. Fonts are already high priority by default.
3. Deprioritize non-critical preloads: For resources not critical for initial render (e.g., a background video or secondary fonts), use `<link rel="preload" fetchpriority="low">`.
4. Coordinate with resource types: Different `as` types have different default priorities. Use `fetchpriority` to override these defaults when necessary.

## Example code

```html
<!-- Elevate priority for a video poster image that acts as the LCP candidate -->
<link rel="preload" href="/images/video-poster.jpg" as="image" fetchpriority="high">

<!-- Elevate priority for a critical LCP image that is hidden in CSS -->
<link rel="preload" href="/images/hero-background.jpg" as="image" fetchpriority="high">

<!-- Deprioritize a secondary font to avoid network contention -->
<link rel="preload" href="/fonts/secondary-font.woff2" as="font" type="font/woff2" fetchpriority="low" crossorigin>
```

## Best Practices

- MANDATORY: Use `fetchpriority="high"` on at most 1-2 critical image preloads to avoid network contention and a diluted priority boost.
- MANDATORY: Use `fetchpriority="high"` on Largest Contentful Paint (LCP) images.
- DO: Limit total preloads on a page to at most 2 images and 2-3 essential fonts to prevent bandwidth contention.
- DO use `fetchpriority="low"` for preloads that should start early but not at the expense of critical resources (especially non-critical fonts).
- DO specify the `as` attribute correctly so the preload is used.
- DO prefer making critical resources (such as LCP images) statically discoverable in HTML with `<img>` tags instead of relying on preloads for background images.
- DO ensure font preloads always have the `crossorigin` attribute (even if same-origin).
- DO NOT use the deprecated `importance` attribute. Use `fetchpriority` instead.

## Fallback strategy

Fetch priority: Newly available since 2024-10-29.
Supported by: Chrome 103 (Jun 2022), Edge 103 (Jun 2022), Firefox 132 (Oct 2024), and Safari 17.2 (Dec 2023).

`fetchpriority` on `<link rel="preload">` is a progressive enhancement. Browsers without support still preload with default priority for that type. Always provide correct `as` and `type` attributes.
