# Performance

## Critical Rendering Path (CRP) Optimization

The Critical Rendering Path controls how fast the browser turns HTML, CSS, and JS into pixels.

### DOs
- DO inline critical CSS: Extract above-the-fold styles into HTML `<head>`. Defer the rest of the stylesheet.
- DO use `async` or `defer` for all non-critical scripts: Stop blocking the DOM parser. Use `defer` for DOM/interdependent scripts; `async` for independent ones. Prefer `type="module"` (deferred by default; `defer` optional, but `async` works on independent module scripts).
- DO split CSS by media queries: Use `media` on `<link>` tags to download unused stylesheets (e.g., print, desktop on mobile) without blocking render.
- DO utilize resource hints: Add `preconnect` or `dns-prefetch` for essential third-party domains (e.g., font foundries, API endpoints) for early TLS handshakes.

### DON'Ts
- DON'T use `@import` in CSS: Sequential request chains delay CSSOM construction.
- DON'T place large non-critical JavaScript in `<head>`: It halts DOM construction until downloaded, parsed, and executed.
- DON'T load invisible or unreachable CSS/JS: Apply tree-shaking and CSS minification before deploy.

### Code Examples

**HTML: Deferring Non-Critical CSS & Scripts**
```html
<!-- Inline critical styles directly in head -->
<style>
  body { margin: 0; font-family: system-ui; }
  .hero { min-height: 100vh; }
</style>

<!-- Defer non-critical CSS -->
<link rel="preload" href="non-critical.css" as="style" onload="this.onload=null;this.rel='stylesheet'">
<noscript><link rel="stylesheet" href="non-critical.css"></noscript>

<!-- Load CSS conditionally based on viewport -->
<link rel="stylesheet" href="mobile.css" media="(max-width: 768px)">

<!-- Defer JavaScript execution -->
<script defer src="app-bundle.js"></script>
```

### The Resource Hint Navigator

| Hint | Tool Use Case | Example |
| :--- | :--- | :--- |
| `preconnect` | Resolve TLS/DNS for known third-party APIs | API endpoints, font services |
| `dns-prefetch` | Lean fallback for non-critical third-party origins | Ad servers, analytics fallbacks |
| `preload` | Same-origin asset needed *now* for rendering | Hero images, render-blocking fonts |
| `prefetch` | Assets needed for next-page navigation | Next-page bundle, detail views |

**Single-Sentence Mental Model**: "Preconnect for domains, Preload for viewport, Prefetch for futures."

## Largest Contentful Paint (LCP) & Resource Fetching

LCP measures render time for the largest visible text or image block in the viewport. Prioritize visible elements and prepolish.

### DOs
- DO declare the LCP image in standard HTML: Put LCP images in raw HTML so the preload scanner finds them immediately. Use `<img>` (preferred) or `<link rel="preload" as="image">` where JS/CSS loads it; never make JS/CSS the only source.
- DO use `fetchpriority="high"` on the LCP images: It tells the heuristic engine to start the LCP download earlier despite render-blocking CSS/JS and layout. Set it on `<img>` (`<img fetchpriority="high">`) and preload (`<link rel="preload" as="image" fetchpriority="high">`).
- DO use `fetchpriority="low"` to demote competing elements not in the initial viewport: Lower priority for large images/carousels that are *not* the primary LCP element and not initially visible, but may download near the viewport or hidden with CSS (e.g., `overflow:scroll` for carousels). They still download, but after higher-priority queued resources.
- DO use `loading="lazy"` to avoid loading competing elements far out of the initial viewport: Lazy-load images, iframes, and video/audio media well outside the viewport to avoid fetching. They do not download when well outside, but download in or near the viewport (depending on browser heuristics and connection settings),.

### DON'Ts
- DON'T lazy-load the LCP image: Never apply `loading="lazy"` to above-the-fold images; it delays fetch until layout and severely degrades LCP.
- DON'T overuse `fetchpriority="high"`: Prioritization is zero-sum; too many high-priority resources cause network contention and cancel the benefit.
- DON'T implement complex JavaScript loaders for the hero section: Client-side LCP rendering adds long request chains (HTML -> JS -> Execution -> Image Request).

### Code Examples

**HTML: LCP Image Optimization**
```html
<!-- Standard LCP Image -->
<img 
  src="/images/hero.webp" 
  alt="Hero Product" 
  fetchpriority="high" 
  width="1200" 
  height="600"
>

<!-- Preloading a CSS-based LCP background -->
<link rel="preload" as="image" href="/images/bg-hero.webp" fetchpriority="high" type="image/webp">

<!-- Demoting an offscreen non-LCP carousel image -->
<img src="/images/carousel-2.webp" fetchpriority="low" loading="lazy" alt="Slide 2">
```

## Interaction to Next Paint (INP) & Main Thread Unblocking

INP measures interactive event latency across the page lifecycle. Long-running main-thread JS tasks cause poor INP.

### DOs
- DO break up long tasks: Split JS execution over 50ms. Yield to the main thread frequently so the browser processes pending user inputs.
- DO use `scheduler.yield()` with a fallback: It places task continuations at the *front* of the queue. Fall back to a Promise-wrapped `setTimeout` where unsupported.
- DO debounce or throttle rapid event listeners: Limit handler execution frequency on `scroll`, `resize`, or rapid `input` events.
- DO separate UI updates from heavy computations: Update UI synchronously for immediate visual feedback, then push background work to a Web Worker or deferred task.

### DON'Ts
- DON'T rely solely on `setTimeout(..., 0)` for continuous yielding: It places continuations at the *back* of the task queue, potentially delaying long while other tasks are pending. Use `scheduler.yield()` where available.
- DON'T cause layout thrashing: Do not interleave DOM reads (`offsetHeight`, `getBoundingClientRect`) and writes (`style.height`) in one loop. Batch reads, then writes.
- DON'T block the thread with recurring timers: Avoid heavy `setInterval` polling that starves the main thread.

### Code Examples

**JS: `scheduler.yield` Polyfill and Usage**
```javascript
// Polyfill for yielding to main thread
async function yieldToMain() {
  if ('scheduler' in window && 'yield' in scheduler) {
    return await scheduler.yield();
  }
  return new Promise(resolve => setTimeout(resolve, 0));
}

// Processing a large array without blocking user input
async function processLargeList(items) {
  for (let i = 0; i < items.length; i++) {
    processItem(items[i]);
    
    // Yield every 50 iterations to allow rendering/interaction
    if (i % 50 === 0) {
      await yieldToMain();
    }
  }
}
```

### Main Thread Task Slicing Heuristic

**The 50ms Rule for INP**:
- **< 50ms**: Execute synchronously.
- **50ms - 250ms**: Slice tasks and yield with `scheduler.yield()`.
- **> 250ms**: Offload to a Web Worker.

## Third-Party Script Management

Third-party scripts (analytics, ads, chat widgets) mainly congest the main thread.

### DOs
- DO avoid third-party scripts blocking main content: Use `defer` on all third-party scripts unless critical to page load; place them in the page footer, not `<head>`.
- DO self-host critical third-party dependencies: Host libraries on the origin to reduce DNS lookups and enforce custom `Cache-Control` logic.

### Code Examples

**HTML: Third-Party Script Execution**
```html
<!-- 1. Place third-party scripts near the end of the page with the defer attribute -->
<script defer src="https://www.example.com/third-party.js"></script>
```

## CSS Rendering & Containment Optimization

Rendering involves Layout, Style, Paint, and Compositing. CSS Containment limits their scope on large, complex pages where they hurt performance.

### DOs
- DO use `content-visibility: auto` on off-screen sections on large, complex pages: Skip layout and paint calculations for subtrees until they approach the viewport.
- DO pair `content-visibility` with `contain-intrinsic-size`: Prevent layout shifts and scrollbar jumping with a placeholder height/width.
- DO derive `contain-intrinsic-size` from content: Use `auto` and a value from known content (text size, spacing, graphics, character count). Prefer `rem`, `lh`, `cap`, or `ch` matching inner element values, not `px`. If items vary, use an average.
- DO apply explicit CSS containment (`contain`): For isolated UI components (e.g., modals, widgets), use `contain: layout style paint` to prevent internal changes triggering page-wide reflows.

### DON'Ts
- DON'T apply `content-visibility: auto` on smaller, simpler pages: Gains are negligible; content jumping risks side effects.
- DON'T apply `content-visibility: auto` to above-the-fold content: The browser still evaluates it, and containment adds needless overhead to visible elements.
- DON'T overuse `will-change` globally: Indiscriminate `will-change: transform` consumes excessive VRAM, causing GPU crashes or sluggish rendering.
- DON'T forget accessibility when hiding elements: `content-visibility: auto` keeps elements in the DOM for screen readers. To hide them truly from assistive technology, manage `aria-hidden` manually.

### Code Examples

**CSS: Content Visibility and Containment**
```css
/* Optimize a long list of articles below the fold */
.article-list-item {
  content-visibility: auto;
  contain-intrinsic-size: auto 600px; /* Provides a 600px placeholder */
}

.row {
  --row-gap: .4rem;
  --title-height: 1lh;
  --description-height: 0.85lh;

  display: grid;
  row-gap: var(--row-gap);
  content-visibility: auto;
  /* The sum of the title height, row gap, and description height should be the size of the contents when skipped for rendering. */
  contain-intrinsic-block-size: auto calc(var(--title-height) + var(--row-gap) + var(--description-height));
}

/* Scope a complex widget to prevent layout thrashing */
.isolated-widget {
  contain: layout style paint;
}

/* Hardware accelerate an animation only on hover */
.interactive-button:hover {
  will-change: transform;
  transform: scale(1.05);
}
```

## Modern Image & Media Optimization

Images usually are the largest page payload. Optimization requires format negotiation, responsive sizing, and layout stabilization.

### DOs
- DO serve modern formats (AVIF / WebP / JPEG XL): Use `<picture>` for AVIF or JPEG XL (best compression), fall back to WebP, then JPEG/PNG for legacy browsers.
- DO apply explicit `width` and `height` attributes: Native attributes compute aspect ratio immediately, reserve space, and eliminate CLS. Set dimensions as HTML attributes or CSS properties.
- DO utilize `loading="lazy"` on all below-the-fold images: Defer network requests for outside-viewport images with native lazy loading.
- DO implement responsive images with `srcset` and `sizes`: Serve resolutions matched to screen density and viewport width to avoid desktop-sized downloads on mobile.

### DON'Ts
- DON'T lazy load above-the-fold images: This harms LCP. Visible images must use `loading="eager"` (default).
- DON'T delete necessary dimensions: Missing width/height on lazy loaded images causes layout shifts.
- DON'T omit the `sizes` attribute when using `srcset`: Without `sizes`, the browser assumes `100vw` and downloads the largest image.

### Code Examples

**HTML: Comprehensive Responsive Image Component**
```html
<picture>
  <!-- Modern Formats with Source Negotiation -->
  <source type="image/avif" srcset="hero-400w.avif 400w, hero-800w.avif 800w" sizes="(max-width: 600px) 100vw, 50vw">
  <source type="image/webp" srcset="hero-400w.webp 400w, hero-800w.webp 800w" sizes="(max-width: 600px) 100vw, 50vw">
  
  <!-- Fallback + Dimensions + Priority for Above-The-Fold -->
  <img 
    src="hero-800w.jpg" 
    alt="Descriptive text" 
    width="800" 
    height="600"
    fetchpriority="high"
    loading="eager"
  >
</picture>

<!-- Below-The-Fold Image -->
<img 
    src="footer-icon.png" 
    alt="Footer Logo" 
    width="100" 
    height="100"
    loading="lazy"
>

<!-- DO: Use native lazy loading for below the fold iframes -->
<iframe src="https://example.com/map" width="800" height="600" loading="lazy" title="Example Map"></iframe>
```

## Service Workers & Caching Strategies

Service Worker caching lets applications bypass the network and serve resources from disk/memory.

### DOs
- DO use a `CacheFirst` strategy for static, versioned assets: Serve immutable files (fonts, hashed JS/CSS bundles) directly from cache for instant loading.
- DO use `StaleWhileRevalidate` for dynamic, non-critical resources: For slightly stale-tolerant API calls, serve from cache immediately and update silently in the background.
- DO implement a `NetworkFirst` strategy for HTML documents: Serve the latest application shell and manifest, falling back to cache only offline.
- DO restrict cache sizes and expiry: Use expiration plugins so the Service Worker cannot exhaust device storage quota.

### DON'Ts
- DON'T cache opaque responses blindly: Third-party responses without CORS headers are "opaque"; caching them heavily consumes quota and fails silently. Use only `NetworkFirst` or `StaleWhileRevalidate`.
- DON'T cache POST requests: Service workers cannot cache non-GET requests natively. Implement background sync queues for offline submissions.
- DON'T bypass versioning: Failing to update asset hashes/versions traps users in infinite cache loops.
- DON'T use `Cache-Control: no-store` for non-sensitive resources: It prevents **Back-Forward Cache (bfcache)** storage, significantly slowing perceived performance. Use only for truly private data. Use `Cache-Control: no-cache` or `max-age=0` for pages needing fresh content.

### Code Examples

**JS: Service Worker Caching via Workbox**
```javascript
import { registerRoute } from 'workbox-routing';
import { CacheFirst, StaleWhileRevalidate, NetworkFirst } from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';

// 1. HTML Documents: Network First
registerRoute(
  ({ request }) => request.mode === 'navigate',
  new NetworkFirst({ cacheName: 'pages-cache' })
);

// 2. Static Assets (JS, CSS, Fonts): Cache First
registerRoute(
  ({ request }) => ['style', 'script', 'font'].includes(request.destination),
  new CacheFirst({
    cacheName: 'static-resources',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxEntries: 50, maxAgeSeconds: 30 * 24 * 60 * 60 })
    ]
  })
);

// 3. API Responses: Stale While Revalidate
registerRoute(
  ({ url }) => url.pathname.startsWith('/api/v1/content'),
  new StaleWhileRevalidate({
    cacheName: 'api-cache',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] })
    ]
  })
);
```

## Web Fonts Optimization

Web fonts commonly cause render blocking. Optimizing reduces the Flash of Invisible Text (FOIT) and speeds initial rendering.

### DOs
- DO preload critical fonts: Use `<link rel="preload" as="font" type="font/woff2" crossorigin>` for above-the-fold fonts; include `crossorigin` for all fonts, even same-origin.
- DO subset fonts: Trim font weights and glyph variations to required characters only.

### DON'Ts
- DON'T preload all fonts: Over-preloading causes network contention starving other critical assets.
- DON'T use `fetchpriority="high"` on fonts: Fonts load at high priority by default; `fetchpriority="high"` is unnecessary.

### Code Examples

**CSS: Font Loading Face**
```css
@font-face {
  font-family: 'Modern Sans';
  src: url('/fonts/modern-sans.woff2') format('woff2');
}
```

**HTML: Critical Font Preload**
```html
<!-- Always use crossorigin for fonts even if on the same origin -->
<link rel="preload" href="/fonts/modern-sans.woff2" as="font" type="font/woff2" crossorigin>
```

## Video Performance & Metrics

Video payloads are among the heaviest assets. Optimization reduces bandwidth stall and preserves Cumulative Layout Shift (CLS) stability.

### DOs
- DO specify explicit `width` and `height` attributes: Native dimensions reserve layout space and prevent CLS.
- DO provide a `poster` image fallback: Show a lightweight placeholder while the video buffers for better perceived performance.
- DO use `<link rel="preload" as="image" fetchpriority="high">` for poster images where the video is LCP: This downloads the image as fast as possible.
- DO use `preload="none"` for non-critical videos: Delay bandwidth consumption for below-the-fold or non-autoplaying videos.
- DO serve modern formats via source negotiation: Offer WebM (better compression) alongside standard MP4.
- DO use `loading="lazy"` for offscreen videos: Lazy loading defers `poster` and `preload` downloads until the video is in or near the viewport.

### DON'Ts
- DON'T auto-play video files blindly: Rely on user intent or use progressive enhancement streams.
- DON'T auto-play large video files at all: Rely on user intent before downloading large files.

### Code Examples

**HTML: Accessible and Dynamic Video Loader**
```html
<video 
  controls 
  width="1200" 
  height="675"
  poster="/images/video-poster.webp" 
  preload="none"
  loading="lazy"
>
  <source src="/videos/intro.webm" type="video/webm">
  <source src="/videos/intro.mp4" type="video/mp4">
  <!-- Include accessibility tracks -->
  <track src="/video-caps.vtt" kind="captions" srclang="en" label="English">
</video>
```

## JavaScript Code-Splitting

Heavy monolithic bundles block main-thread parse time on low-end devices. Splitting downloads only bytes for the immediate viewport.

### DOs
- DO use dynamic imports: Split routes or heavy UI libraries with standard `import()`.
- DO configure bundler asset chunking: Use Vite or Webpack rollup directives to split third-party vendors from runtime application logic.

### DON'Ts
- DON'T ship a single, enormous `app.js` bundle: It increases parse time and memory consumption for initial views.

### Code Examples

**JS: Route based Dynamic Splitting**
```javascript
// Dynamic import of heavy module only when button is clicked
document.getElementById('heavy-btn').addEventListener('click', async () => {
  const { heavyFunction } = await import('./heavy-module.js');
  heavyFunction();
});
```
