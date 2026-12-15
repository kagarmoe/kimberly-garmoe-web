# Flicker-Free Client-Side A/B Testing

## The Problem

Client-side A/B testing tools load a script that changes the DOM after page construction starts. Without intervention, the user briefly sees original content, then it flickers to the variant. Platforms historically used "anti-flicker snippets" that hide the page with `opacity: 0` until the script finishes or an arbitrary timeout (typically 4 seconds) elapses. This sacrifices progressive rendering, allows clicks on invisible content, and adds paint cycles.

## The Solution

`blocking=render` lets a `<script>` or `<link>` in `<head>` block rendering (not parsing) until the browser fetches and executes it. Experiment scripts get the render-blocking behavior stylesheets have by default. The browser does not paint until the variant is applied: no opacity hacks, no arbitrary timeouts, no flicker.

### Implementation Strategy

1. MANDATORY: Place the experiment script in `<head>` with `blocking="render"`.
2. MANDATORY: Give the script `type="module"` (preferred for inline scripts) or `async` (preferred for external scripts with `src`).
3. DO keep the script small and fast. Rendering waits for execution, so slow scripts delay first paint.
4. DO NOT use `blocking="render"` on scripts that need not run before first paint. Use it only when output must appear in the initial render.
5. DO NOT apply `blocking="render"` outside `<head>`. Only `<head>` scripts can block rendering.

## Implementation Guide

### Basic Setup

MANDATORY: Load the script with both `async` and `blocking="render"`. `async` prevents blocking HTML parsing (the DOM builds while the script fetches). `blocking="render"` prevents painting until it executes.

```html
<head>
  <!--
    MANDATORY: Both `async` and `blocking="render"` are required.
    - `async`: Prevents parser-blocking, so the DOM is built in parallel.
    - `blocking="render"`: Holds rendering until the script executes,
      ensuring experiment changes are applied before the user sees anything.
  -->
  <script
    src="https://cdn.example.com/experiment-sdk.js"
    async
    blocking="render"
  ></script>
</head>
```

### Loading Experiment-Specific Styles

For a variant stylesheet, use `blocking="render"` on the `<link>`. `<head>` stylesheets block rendering by default, but dynamically injected or script-added stylesheets do not. Use `blocking="render"` explicitly for dynamic stylesheets or to state intent.

```html
<head>
  <!--
    DO: Use blocking="render" on experiment stylesheets that are
    dynamically inserted or conditionally loaded by the experiment SDK.
    This ensures variant styles are applied before first paint.
  -->
  <link
    rel="stylesheet"
    href="https://cdn.example.com/experiment-variant-b.css"
    blocking="render"
  >
</head>
```

### Inline Experiment Script

If lightweight, inline the experiment as a module script with `blocking="render"`. Useful when the logic fetches configuration and applies DOM changes directly.

```html
<head>
  <!--
    DO: Use an inline module script when the experiment logic is small.
    Module scripts are deferred by default (non-parser-blocking),
    and blocking="render" ensures rendering waits for execution.
  -->
  <script type="module" blocking="render">
    // Fetch the experiment configuration from your testing platform.
    const config = await fetch('/api/experiment?id=homepage-cta')
      .then(res => res.json());

    // Apply the variant by setting a data attribute on <html>.
    // CSS rules keyed to this attribute will style the variant.
    document.documentElement.dataset.variant = config.variant;
  </script>

  <style>
    /* Default styles (control group) */
    .cta-button {
      background-color: blue;
    }

    /* Variant B styles, activated by the data attribute */
    [data-variant="b"] .cta-button {
      background-color: green;
    }
  </style>
</head>
```

## Best Practices

- MANDATORY: The experiment script MUST run quickly. A slow script delays all rendering. Set a performance budget (e.g. under 100ms) for it.
- DO split heavy experiment logic from the render-blocking script. Load a small render-blocking stub that applies the variant; load heavier tracking/analytics separately with `async` or `defer` (no `blocking="render"`).
- DO use a data attribute on `<html>` or `<body>` for the active variant and CSS selectors keyed to it. This avoids direct DOM changes while render-blocking.
- DO NOT use `blocking="render"` on analytics, tracking, or non-visual scripts. Only scripts that change first paint should block rendering.
- DO NOT combine `blocking="render"` with legacy anti-flicker snippets; both solve the same problem and add delays.

## Fallback Strategies

blocking="render": Limited availability. Chrome 105 (Sep 2022), Edge 105 (Sep 2022), Safari 18.2 (Dec 2024). Unsupported: Firefox.

Browsers without `blocking` ignore it. The script loads with default behavior (`async` above), which may cause flicker. A fallback is required for unsupported browsers.

### Fallback: Anti-Flicker Snippet

DO: Use a lightweight anti-flicker snippet only when `blocking="render"` is unsupported. Feature-detect support and skip the fallback when native support exists.

```html
<head>
  <!--
    DO: Load the experiment script with blocking="render" for
    browsers that support it. This is the preferred approach.
  -->
  <script
    src="https://cdn.example.com/experiment-sdk.js"
    async
    blocking="render"
  ></script>

  <script>
    // DO: Only apply the anti-flicker fallback in browsers
    // that do not support blocking="render".
    if (!Object.hasOwn(HTMLScriptElement.prototype, 'blocking')) {
      // Hide the page until the experiment script runs.
      document.documentElement.classList.add('ab-loading');

      // DO: Set a timeout to reveal the page if the experiment
      // script takes too long. This prevents an indefinitely
      // blank page on slow connections. Adjust the timeout
      // to match your experiment SDK's expected load time.
      setTimeout(() => {
        document.documentElement.classList.remove('ab-loading');
      }, 4000);
    }
  </script>

  <style>
    /*
      DO: Use opacity to hide content during experiment loading.
      This is only applied when blocking="render" is unsupported.
    */
    .ab-loading {
      opacity: 0 !important;
    }
  </style>
</head>
```
```javascript
// DO: In your experiment SDK's initialization callback,
// remove the fallback class to reveal the page.
function onExperimentReady() {
  document.documentElement.classList.remove('ab-loading');
}
```

## Other Considerations

1. Performance Impact: `blocking="render"` trades first-paint speed for visual correctness. Monitor Largest Contentful Paint (LCP) and First Contentful Paint (FCP) to avoid excessive delay.
2. Third-Party Script Reliability: A third-party CDN outage for the experiment SDK could block rendering entirely. The browser applies its own timeout heuristics (possibly longer than 4 seconds), but `blocking="render"` has no developer-controlled timeout. Ensure the provider has strong uptime guarantees.
3. Server-Side Alternatives: For performance-critical pages, consider server-side A/B testing (the server renders the correct variant directly), which removes flicker with no render-blocking cost. Use client-side `blocking="render"` only when server-side testing is infeasible.