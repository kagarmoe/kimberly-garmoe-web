# Out-of-Order (OOO) HTML Streaming

Out-of-Order (OOO) HTML Streaming (aka Declarative Partial Updates) differs from top-to-bottom linear HTML processing. Developers define placeholders earlier in a document, then patch them with later content in the same network stream or new imperative JavaScript streaming APIs.

## Quick Overview

The feature has two mechanisms:

1. **Declarative Patching (HTML-based)**: Uses new processing instructions (`<?marker>`, `<?start>`, `<?end>`) and `<template for>` to swap DOM content as it streams from the server.
2. **Imperative setting and streaming (JS-based)**: New methods (e.g., `streamHTML()`, `setHTMLUnsafe()`) set HTML or pipe readable streams directly into DOM elements, with native performance and optional script execution.

## Best Practices

* **Prioritize Above-the-Fold Content**: Stream critical UI (header, hero, primary navigation, primary content) first. Use placeholders for expensive or lower-priority components (e.g. comments, ads, related content).
* **Implement Native Loading States**: Wrap fallback content in `<?start>` and `<?end>` markers. The browser replaces everything between them when the matching `<template for>` arrives.
* **Minimize Cumulative Layout Shift (CLS)**: Give placeholders stable dimensions. If final content size is unknown, use skeleton screens or CSS `aspect-ratio` to reserve space and prevent jarring shifts.

## Accessibility Considerations

Out-of-order updates can confuse screen reader users, people with cognitive impairments, and non-pointer users. Do not lose focus when replacing a placeholder containing the active element.

When content takes a subjectively long time to stream, provide text-based progress information, such as a "Loading..." notification in a live region. This stops users thinking the page is "broken".

Do not inform users of every content change during streaming. Too many notifications are disruptive and irritating, even with good intentions. In particular:

* MANDATORY: Apply live region markup only to the progress text container. Do not wrap all content in a live region. Screen readers would announce the full "patched" content when streaming completes, overwhelming users.
* MANDATORY: Do not use `role="alert"` for progress information. Some screen readers (e.g. NVDA) announce "Alert" before the live region text. This is irritating, especially when content is not an alert.

Choose an approach from the streamed content and populated components.

Examples:

1. **A dashboard with several panels:** Each panel opens in stages before the user can interact with the main content section as a whole. Some panels take time to load, often a minute or more. A live region notification is necessary. Apply `aria-busy="true"` to the affected panel container so screen reader users know contents are not ready for interaction. Set it to `false` when streaming completes.
   * MANDATORY: Do not nest the live region notification inside panels with `aria-busy="true"`. Screen readers would not announce the live region until all content loads.
   * MANDATORY: Keep focus where it is while content loads. Do not move it to the content during or after loading.
2. **A single page application:** The app is one HTML document. When a link activates, the app replaces existing content with new streamed content instead of opening a new page. Unless streamed content takes time to render, no live region notification is necessary. Focus should move to the new content start when streaming completes.
3. **A product page that streams content as the user scrolls:** On load, the user sees 10 products. As the user scrolls, more products stream into the list. During the short delay, show "Loading additional products...", then replace it with new content. As in the first example, wrap this message in a live region, apply `aria-busy` to the updating content container (reset to `aria-busy="false"` when fully loaded), and keep focus where it is. Do not move focus to the new content.
4. **A mega menu with a streamed submenu:** Submenu content may stream out-of-order while collapsed, or almost immediately when expanded. Users interact with it as if not streamed. Impact on screen reader users is negligible, so no live region or extra focus management is needed.
5. **A profile widget added to the header after an API status call:** On initial load, a "Login" link appears on the right side of the header. If the user is logged in, a profile menu button immediately replaces it. For these users, the change is barely noticeable. As in the previous example, no live region notification is needed, and focus should not move to the new content.

## Implementation Details

### 1. Declarative HTML Markers

The browser uses specific processing instructions to locate patch points.

```html
<!-- A simple insertion point -->
<div id="sidebar">
  <?marker name="dynamic-comments">
</div>

<!-- A replacement range with loading state -->
<main>
  <?start name="main-content">
    <div class="skeleton" role="status">Loading main content...</div>
  <?end>
</main>

... (other content) ...

<!-- Later in the same stream, provide the content -->
<template for="dynamic-comments">
  <div class="comments">...</div>
</template>

<template for="main-content">
  <article>
    <h1>The Real Content</h1>
    <p>This replaces the skeleton div automatically.</p>
  </article>
</template>
```

After a `<template>` replaces an insertion point, that insertion point no longer exists and cannot be reused. A `<template>` can contain insertion points for later use in the stream.

```html
 <?start name="replaced-content">
  <div class="skeleton">
<?end>
<!-- Later in the same stream, provide initial content -->
<template for="replaced-content">
  <?start name="replaced-content">
    <div>Quickly computed result</div>
  <?end>
</template>
<!-- Later in the same stream, provide full content -->
<template for="replaced-content">
  <?start name="replaced-content">
    <div>Full result</div>
  <?end>
</template>
```

### 2. Imperative JS Streaming

The browser provides 24 methods (6 actions, 4 variations each) to update the DOM statically (from a string) or via a stream.

#### API Reference Matrix

| Action | Static (Safe) | Streaming (Safe) | Static (Unsafe) | Streaming (Unsafe) |
| :--- | :--- | :--- | :--- | :--- |
| **Set** | `setHTML()` | `streamHTML()` | `setHTMLUnsafe()` | `streamHTMLUnsafe()` |
| **Replace** | `replaceWithHTML()` | `streamReplaceWithHTML()` | `replaceWithHTMLUnsafe()` | `streamReplaceWithHTMLUnsafe()` |
| **Before** | `beforeHTML()` | `streamBeforeHTML()` | `beforeHTMLUnsafe()` | `streamBeforeHTMLUnsafe()` |
| **Prepend** | `prependHTML()` | `streamPrependHTML()` | `prependHTMLUnsafe()` | `streamPrependHTMLUnsafe()` |
| **Append** | `appendHTML()` | `streamAppendHTML()` | `appendHTMLUnsafe()` | `streamAppendHTMLUnsafe()` |
| **After** | `afterHTML()` | `streamAfterHTML()` | `afterHTMLUnsafe()` | `streamAfterHTMLUnsafe()` |

#### Key Concepts

* **Safe vs. Unsafe**:
  * **Safe** methods (e.g., `setHTML()`) use a built-in sanitizer by default to strip dangerous content such as `<script>` tags. Pass a custom `Sanitizer` object in the options to apply it in addition to the default sanitizer.
  * **Unsafe** methods (e.g., `setHTMLUnsafe()`) do not sanitize by default, but accept a custom `Sanitizer`. To run scripts in new content, explicitly pass `{ runScripts: true }`. **IMPORTANT**: Use unsafe methods only with trusted content where safe methods do not work.
* **Static vs. Streaming**:
  * **Static** methods take a string (or `TrustedHTML`) and apply it immediately.
  * **Streaming** methods return a `WritableStream`. Pipe content (e.g., from a `fetch` response) directly into the DOM. The browser renders it incrementally as chunks arrive.

#### Example: Streaming a Fetch Response

Pipe `fetch()` responses into a target element without manual chunk handling.

```javascript
// Pipe the stream directly into the element
await response.body
  .pipeThrough(new TextDecoderStream())
  .pipeTo(target.streamHTML());

// Or use the `textStream()` convenience method which streams directly without needing the intermediate `TextDecoderStream()` step
await response
  .textStream()
  .pipeTo(target.streamHTML())
```

## Use Case Reference Matrix

* **Island Architecture**: Hydrate independent interactive components on static HTML without a full framework runtime.
* **Deferred "Expensive" Blocks**: Deliver the page shell immediately and stream database-heavy components when available.
* **Single Page Application (SPA) Updates**: Stream large UI transitions in SPAs with `streamHTML()` instead of waiting for a full JSON payload and manual DOM construction.

## Anti-Patterns & Warnings (DO NOT DO THIS)

* **Do not use OOO streaming for everything.** Over-fragmenting increases stream complexity and can delay content if the browser spends too much time patching small nodes.
* **Do not ignore Trusted Types.** With `*Unsafe` methods in Trusted Types environments, pass a sanitized policy object if required.
* **Do not assume script execution order.** Scripts in a `<template for>` execute as soon as they patch into the document. Do not rely on a specific sequence relative to other deferred templates.
* **Do not use without a polyfill strategy.** Provide a fallback or polyfills (`html-setters-polyfill` and `template-for-polyfill`) to support required browsers until the feature becomes Baseline.

## Fallback strategies

Support for <template for>: Limited availability.
Supported: Chrome 150 (Jun 2026), Edge 150 (Jul 2026).
Unsupported: Firefox, Safari.

Support for HTML setter methods: Limited availability.
Supported: Chrome 157 (Nov 2026), Edge 157 (Nov 2026).
Unsupported: Firefox, Safari.

Support for HTML streaming setters: Limited availability.
Supported: Chrome 157 (Nov 2026), Edge 157 (Nov 2026).
Unsupported: Firefox, Safari.

Support for HTML processing instructions: Limited availability.
Supported: Chrome 150 (Jun 2026), Edge 150 (Jul 2026).
Unsupported: Firefox, Safari.

Use polyfills such as `template-for-polyfill` and `html-setters-polyfill` to emulate the API for non-supporting browsers.

Browsers without `html-processing-instructions` support parse `<?marker>`, `<?start>`, and `<?end>` as comments. `template-for-polyfill` recognizes these comments as markers, so keep the same processing instruction syntax for all browsers. Do not rewrite markers as HTML comments or elements for non-supporting browsers.

`html-setters-polyfill` does not sanitize in browsers without Sanitizer API support.

### Fallbacks & browser support for Sanitizer API

Support for Sanitizer API: Limited availability.
Supported: Chrome 146 (Mar 2026), Edge 146 (Mar 2026), Firefox 148 (Feb 2026).
Unsupported: Safari.

If native Sanitizer API is unavailable in your target browsers, load a library such as **DOMPurify** only when native support is missing. This avoids shipping it to browsers that do not need it. Use `in` checks for feature detection so the check works in older browsers.

```javascript
let domPurifyPromise;

function loadDOMPurify() {
  // Code-split with your bundler so DOMPurify is only downloaded when needed
  domPurifyPromise ??= import('dompurify').then((mod) => mod.default ?? mod);
  return domPurifyPromise;
}

export async function safeSetHTML(el, html) {
  const elements = ['p', 'b', 'i', 'strong', 'em'];
  const attributes = ['class'];

  if ('setHTML' in Element.prototype) {
    // setHTML() accepts a plain configuration object as the sanitizer
    el.setHTML(html, { sanitizer: { elements, attributes } });
  } else {
    const DOMPurify = await loadDOMPurify();
    el.innerHTML = DOMPurify.sanitize(html, {
      ALLOWED_TAGS: [...elements, '#text'],
      ALLOWED_ATTR: attributes,
      // Match the native Sanitizer: strip aria-*/data-* and disallowed element content
      ALLOW_ARIA_ATTR: false,
      ALLOW_DATA_ATTR: false,
      KEEP_CONTENT: false
    });
  }
}
```

By default, DOMPurify keeps `aria-*`/`data-*` attributes (even with `ALLOWED_ATTR`) and removed elements' text. Native Sanitizer strips `aria-*`/`data-*` and removes disallowed elements with their content. Set `ALLOW_ARIA_ATTR: false`, `ALLOW_DATA_ATTR: false`, `KEEP_CONTENT: false`, and allow `#text` so DOMPurify matches native behavior. DOMPurify lacks a built-in `replaceWithChildrenElements` equivalent; avoid that option in configurations needing a matching fallback.

If the page enforces Trusted Types (`require-trusted-types-for 'script'`), assigning a string to `innerHTML` throws. `setHTML()` needs no Trusted Types policy, but the fallback does. Pass `RETURN_TRUSTED_TYPE: true` to `DOMPurify.sanitize()` and allow its `dompurify` policy name in your `trusted-types` CSP directive.
