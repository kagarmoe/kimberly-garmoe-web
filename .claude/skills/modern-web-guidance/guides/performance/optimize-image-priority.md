# Optimize image priority

Browsers use heuristics to assign image loading priorities. These defaults may not match your page's Largest Contentful Paint (LCP).

Use `fetchpriority` on an `<img>` element to signal image importance to the browser. Critical images load faster, and non-essential images do not compete for bandwidth.

The `loading=lazy` attribute stops the browser from downloading images that are sufficiently off-screen. This can also help prioritize images.

## How to implement

1. Identify the LCP image: Find the most likely Largest Contentful Paint candidate (usually the hero image at page top).
2. Elevate LCP priority: Add `fetchpriority="high"` to the `<img>` for the LCP candidate.
3. Deprioritize non-critical images: For images in secondary UI or revealed only after interaction (such as mega menus, modals, or off-screen carousel slides), add `fetchpriority="low"`.
4. Optimize lazy loading: Never use `loading="lazy"` on the LCP image. For standard below-the-fold images, `loading="lazy"` defers the request until the user scrolls near them. Do not add `fetchpriority="low"` to these images; they should load at normal priority when scrolled into view. Reserve `fetchpriority="low"` for images technically "above the fold" but not initially visible (e.g. hidden carousel slides or mega menus). Hidden images can also use `loading="lazy"`; the browser respects the low priority.
5. Prefer default priorities: For normal loading priority, omit the `fetchpriority` attribute instead of setting it to `auto`. 

## Example code

```html
<!-- Elevate priority for the LCP image -->
<img src="/images/hero-lcp.jpg"
     alt="Main Banner"
     fetchpriority="high"
     width="800" height="400">

<!-- Deprioritize initially hidden images above the fold -->
<!-- Additionally use `loading="lazy"` if there are likely to be many images-->
 <div class="carousel">
     <img src="/images/gallery-alt.jpg"
          alt="Gallery Image 1"
          width="400" height="300">
     <img src="/images/gallery-alt.jpg"
          alt="Gallery Image 2"
          fetchpriority="low"
          loading="lazy"
          width="400" height="300">
<div>

<!-- Deprioritize images revealed only after user interaction -->
<img src="/images/mega-menu-promo.jpg"
     alt="Special Offer"
     fetchpriority="low"
     width="300" height="150">

<!-- Use lazy loading ALONE for standard below-the-fold images -->
<img src="/images/footer-logo.png"
     alt="Footer Logo"
     loading="lazy"
     width="120" height="60">

<!-- Omit fetchpriority for images with standard priority -->
<img src="/images/standard-image.jpg"
     alt="Standard Image"
     width="400" height="300">
```

## Best practices

- MANDATORY: Always apply `fetchpriority="high"` to the LCP image.
- MANDATORY: Use `fetchpriority="high"` on at most 1-2 critical images. More images cause network contention and dilute the boost.
- MANDATORY: Use `fetchpriority="low"` for images technically "above the fold" but initially hidden (e.g. hidden carousel slides, mega menu images).
- MANDATORY: Do not use `fetchpriority="low"` on standard below-the-fold images already using `loading="lazy"`. They should load at normal priority when entering the viewport.
- RECOMMENDED: Avoid `fetchpriority="auto"`. To get default priority, omit the attribute and keep HTML clean.
- DO NOT combine `fetchpriority="high"` with `loading="lazy"`.
- DO NOT use the deprecated `importance` attribute. `fetchpriority` replaces it, and no browser supports `importance`.
- DO NOT use the deprecated `loading="auto"` value. Chrome initially supported it, but removed support; no browser supports it now.

## Fallback strategy

Fetch priority: Newly available (Baseline 2024-10-29). Chrome 103 (Jun 2022), Edge 103 (Jun 2022), Firefox 132 (Oct 2024), Safari 17.2 (Dec 2023).

The `fetchpriority` attribute is a progressive enhancement for `<img>`. Browsers without support ignore it and use default priority heuristics.