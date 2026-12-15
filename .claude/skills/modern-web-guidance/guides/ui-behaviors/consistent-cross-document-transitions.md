# Consistent Cross-Document Transitions

## The Problem

Cross-document view transitions animate elements between two pages during a same-origin navigation. The browser snapshots the old page, navigates, then animates to the new page. If critical resources are missing when the new page renders (stylesheets, layout scripts, or key DOM elements), the transition animates to an incomplete or unstyled state. Visual glitches follow: elements morph to wrong positions, content reflows mid-animation, or fallback fonts flash to web fonts after the transition.

## The Solution

Put `blocking="render"` on critical `<link>` and `<script>` elements in the new page's `<head>`. Use `<link rel="expect">` to block rendering until specific DOM elements are parsed. The browser starts the transition only when the new page's visual state is stable. It continues parsing HTML in the background and defers only painting.

### Implementation Strategy

1. MANDATORY: Opt in to cross-document view transitions with the `@view-transition` CSS at-rule on both pages.
2. MANDATORY: Keep critical stylesheets in `<head>`: they are render-blocking by default. Dynamically injected stylesheets need explicit `blocking="render"`.
3. DO use `blocking="render"` on `<script>` elements that must execute before the transition animates (e.g. scripts applying a theme or affecting layout).
4. DO use `<link rel="expect" href="#element-id" blocking="render">` to block rendering until above-the-fold content is parsed. This covers all transition types: full-page cross-fades (avoid animating to a blank page), morph animations (ensure named elements exist in the DOM), and script-dependent layouts (ensure styled content is parsed).
5. DO NOT block non-critical content. Block only resources and elements affecting the initial viewport. Too much blocking delays the transition and degrades perceived performance.

## Implementation Guide

### Step 1: Opt in to Cross-Document View Transitions

MANDATORY: Both pages must include the `@view-transition` at-rule. Without it, no cross-document transition occurs.

```css
/*
  MANDATORY: Include this rule in every page that participates
  in cross-document view transitions.
  `navigation: auto` enables transitions for standard navigations
  (link clicks, form submissions, back/forward).
*/
@view-transition {
  navigation: auto;
}

/* MANDATORY Copy-Paste Safety: Disable cross-document view transitions for users requesting reduced motion */
@media (prefers-reduced-motion: reduce) {
  @view-transition {
    navigation: none;
  }
}
```

### Step 2: Block Rendering Until Critical Scripts Execute

If a non-blocking `<head>` script must run before the transition animates (e.g. to apply a theme class or affect layout), mark it `blocking="render"`. Otherwise `async`, `defer`, or `type="module"` scripts may run after the transition starts.

```html
<head>
  <!--
    DO: Mark layout-critical scripts with blocking="render".
  -->
  <script type=module blocking="render">
    // Example: apply a stored theme before the page renders,
    // so the transition snapshot reflects the correct theme.
    document.documentElement.dataset.theme =
      localStorage.getItem('theme') || 'light';
  </script>
</head>
```

### Step 3: Block Rendering Until Key DOM Elements Are Parsed

Stylesheets and `blocking="render"` scripts in `<head>` guarantee only that the browser processed `<head>`. They do not wait for `<body>` content. Without more blocking, the browser may snapshot the new page before above-the-fold elements exist, and the transition animates to a blank or partial page.

`<link rel="expect">` blocks rendering until the browser parses a specific element (by `id`). Its `href` must be a fragment identifier (e.g. `#hero`) matching that element's `id`. Parsing the closing tag releases the block. It guarantees only that the target DOM element exists; it does not wait for external subresources such as `<img>` pixels to download or decode.

DO use `<link rel="expect">` in all these scenarios:

#### Use Case 1: Full-Page Cross-Fade

Without `view-transition-name` on elements, the default `root` transition cross-fades the whole page. If the browser snapshots before above-the-fold content is parsed, the cross-fade goes from the old page to a blank or incomplete page. Block rendering on the element marking the end of visible above-the-fold content.

```html
<head>
  <link rel="stylesheet" href="/css/styles.css">

  <!--
    DO: Block rendering until the main content area is parsed,
    even for a simple cross-fade. Without this, the browser may
    snapshot the page before visible content exists in the DOM,
    causing the cross-fade to reveal a blank or partial page.
  -->
  <link rel="expect" href="#main-content" blocking="render">
</head>
<body>
  <header>...</header>
  <main id="main-content">
    <h1>Page Title</h1>
    <p>Above-the-fold content the user should see immediately.</p>
  </main>
  <!-- Content below the fold does NOT need to be blocked on -->
  <section>...</section>
</body>
```

#### Use Case 2: Morph Animations Between Specific Elements

When elements on both pages share a `view-transition-name`, the browser morphs them smoothly. If the target element is unparsed when the transition starts, the browser cannot find it and the morph degrades to separate exit and entry animations. Block rendering until the element with the `view-transition-name` is parsed.

`<link rel="expect">` pauses rendering only until the target DOM element is parsed. It does not wait for image data to download or decode. An uncached `<img>` may become an empty rectangle in the new-page snapshot. To prevent blank snapshots or layout shifts during image morphs, preload or pre-decode critical images (e.g. `<link rel="preload" as="image">` or prerender the destination page). Also provide explicit sizing fallbacks (`width`/`height` attributes or CSS `aspect-ratio`, plus a placeholder background color).

```html
<head>
  <link rel="stylesheet" href="/css/styles.css">

  <!--
    DO: Preload critical transition images so their pixels are
    available to decode before the new-page snapshot is captured.
    <link rel="expect"> only waits for the DOM element to be parsed,
    NOT for image pixels to download or decode.
  -->
  <link rel="preload" as="image" href="/img/product.webp" fetchpriority="high">

  <!--
    DO: Block rendering until the element participating in the
    morph animation has been parsed. Without this, the browser
    may start the transition before #hero exists, causing the
    morph to degrade to a fade-out/fade-in.
  -->
  <link rel="expect" href="#hero" blocking="render">

  <!--
    When multiple blocking="render" resources are present,
    rendering is blocked until ALL of them are satisfied.
    Here, the browser waits for both the script to execute
    AND the #hero element to be parsed — whichever comes last.
  -->
  <script async blocking="render" src="/js/transition-setup.js"></script>
</head>
<body>
  <header>...</header>
  <section id="hero">
    <h1 style="view-transition-name: page-title">Product Name</h1>
    <!--
      DO: Provide explicit dimensions (width/height or aspect-ratio)
      as a sizing fallback so the snapshot captures the correct layout
      box even if image decoding is still in progress.
    -->
    <img
      style="view-transition-name: hero-image"
      src="/img/product.webp"
      width="800"
      height="600"
      alt="Product"
    >
  </section>
</body>
```

### Step 4: Use Media Queries for Responsive Render Blocking

Viewport sizes can show different amounts of above-the-fold content. Use the `media` attribute on `<link rel="expect">` to block rendering only for content visible at a given viewport width.

```html
<head>
  <!--
    DO: Use media queries to conditionally block rendering.
    On wide screens, both the hero and the sidebar are visible,
    so block until both are parsed. On narrow screens, only the
    hero is visible initially.
  -->
  <link
    rel="expect"
    href="#hero"
    blocking="render"
    media="screen and (width <= 768px)"
  >
  <link
    rel="expect"
    href="#sidebar"
    blocking="render"
    media="screen and (width > 768px)"
  >
</head>
```

### Step 5: Use pagereveal for Context-Dependent Transitions (Optional)

The `pagereveal` event is not required for core render blocking. Use it only when `view-transition-name` values must be assigned dynamically from the navigation source, such as morphing a list item to a detail page heading.

If you assign `view-transition-name` statically in CSS, or use only the default full-page cross-fade, skip this step.

```html
<head>
  <!--
    MANDATORY: The pagereveal listener must be registered before
    the page renders. Inline small setup scripts with blocking="render"
    to avoid an extra network round-trip on cold loads, or use an
    external async script with blocking="render" so the listener is
    registered early without blocking HTML parsing.
    If the listener is registered too late (e.g., in a deferred
    script), the event may have already fired.
  -->
  <script async blocking="render" src="/js/transition-setup.js"></script>
</head>
```
```javascript
// transition-setup.js
window.addEventListener('pagereveal', async (event) => {
  if (!event.viewTransition) return;

  const from = navigation.activation?.from;
  if (!from) return;

  const fromUrl = new URL(from.url);

  // DO: Assign view-transition-name based on navigation context.
  // This enables a morph animation from the product card on the
  // list page to the heading on the detail page.
  if (fromUrl.pathname === '/products/') {
    const heading = document.querySelector('main h1');
    if (!heading) return;

    heading.style.viewTransitionName = 'product-title';

    try {
      await event.viewTransition.ready;
    } catch (error) {
      // Skipped view transitions reject `ready` with InvalidStateError.
      if (error.name !== 'InvalidStateError') {
        throw error;
      }
    } finally {
      // MANDATORY: Remove the temporary name after the transition
      // finishes. Stale names interfere with subsequent navigations
      // and prevent the page from entering the bfcache.
      await event.viewTransition.finished;
      heading.style.viewTransitionName = '';
    }
  }
});
```

## Best Practices

- DO assign `view-transition-name` via CSS when possible. Use JavaScript (via `pagereveal`) only when the name depends on navigation context.
- DO keep render-blocking scripts small and fast. The browser has a built-in timeout (around 4 seconds), then skips the transition entirely (rejecting `viewTransition.ready` with `InvalidStateError` if a transition started).
- DO NOT use `<link rel="expect">` to block on elements deep in the page not visible in the initial viewport. This delays the transition with no visual benefit.
- DO NOT mark analytics, ad-network, tag-manager, or third-party loaders with `blocking="render"`, even if they inject initial-viewport content. Their network latency counts toward the timeout, and their output is not part of the page's stable state.
- DO NOT assign the same `view-transition-name` to multiple elements on one page. Duplicate names make the browser skip the transition.
- Assistive Technology Timing Impact: `blocking="render"` delays visual updates and initial paint. This prevents visual glitches for sighted users but can cause processing latency or deferred initialization for screen readers and other assistive technologies that depend on rendered accessibility trees. Weigh visual continuity against read latency for non-visual users. Keep render-blocking scripts minimal and optimized.

## Fallback Strategies

Cross-document view transitions: Limited availability. Chrome 126 (Jun 2024), Edge 126 (Jun 2024), Safari 18.2 (Dec 2024). Unsupported: Firefox.

They are a good progressive enhancement. Browsers without support ignore `@view-transition`, and standard same-origin navigation runs as without the feature. Supporting browsers get smooth transitions; others get standard navigation. Limited support is not a reason to avoid adoption.

All browsers supporting cross-document view transitions also support `blocking="render"` and `<link rel="expect">`, so no separate fallback is needed.

## Other Considerations

1. Performance Impact: Every render-blocking resource delays the transition start. Minimize render-blocking scripts and use `<link rel="expect">` only for above-the-fold elements. Prerender destination pages with the Speculation Rules API to remove loading delays.
2. Timeout Behavior: If combined render blocking exceeds about 4 seconds, the browser skips the transition (and active `viewTransition.ready` rejects with `InvalidStateError`). Ensure critical resources load well within this window.
3. bfcache Compatibility: Temporary `view-transition-name` assignments left after the transition can prevent bfcache entry. Always remove dynamically assigned names in the `finished` callback.