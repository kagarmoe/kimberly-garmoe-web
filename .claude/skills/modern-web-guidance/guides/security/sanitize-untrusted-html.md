# Sanitizing Untrusted HTML

Displaying user-generated HTML safely is a security challenge. The native **Sanitizer API** strips dangerous content (like `<script>` tags or `on*` attributes) before it reaches the DOM.

Client-side sanitization protects only the rendering page. If the content renders elsewhere (other clients, server-rendered pages, emails), also sanitize on the server as defence in depth, keeping server and client rules compatible.

## 1. Safely Inserting HTML with `setHTML()`

Use `setHTML()` on any `Element` to parse, sanitize, and insert in one step, sanitized for the insertion context.

```javascript
const untrustedHTML = `
  <p>Hello!</p>
  <script>alert('XSS')</script>
  <img src="x" onerror="alert('XSS')">
  <div onclick="doBadThing()">Click me</div>
`;

const container = document.getElementById('output');

// Sanitize and insert in one call
// The default sanitizer removes scripts and event handlers, plus other
// elements and attributes outside its built-in allowlist (such as style)
container.setHTML(untrustedHTML);
```

## 2. Using Custom Sanitizer Configurations

Customize rules with a `Sanitizer` instance defining permitted elements and attributes.

With `Element.setHTML()` and `Document.parseHTML()`, the default `Sanitizer` removes all XSS-unsafe elements and attributes. You cannot make a more permissive `Sanitizer`, only a stricter one.

```javascript
// Define a restrictive configuration that only allows the specified elements and attributes.
const config = {
  elements: ["p", "b", "i", "strong", "em"],
  attributes: ["class"],
  replaceWithChildrenElements: ['div']
};

const mySanitizer = new Sanitizer(config);

// Apply custom sanitization
container.setHTML(untrustedHTML, { sanitizer: mySanitizer });
```

Elements not in `elements` are removed **with their content**. To keep text inside a wrapper, list it (such as `div` above) in `replaceWithChildrenElements`, which removes the element but keeps children.

For a more permissive `Sanitizer` allowing some XSS-unsafe elements or attributes, use a custom Sanitizer with `Element.setHTMLUnsafe()` and `Document.parseHTMLUnsafe()`.

## 3. Parsing User Input with `Document.parseHTML()`

To parse untrusted HTML without inserting it into the live DOM, use `Document.parseHTML()`. It returns an inert `Document` sanitized by default or custom rules, so you can inspect or transform nodes (e.g. build a preview or extract text) before insertion.

Move the resulting nodes into the page; do not serialize to a string and re-parse with `innerHTML`, which can reintroduce mutation XSS (mXSS).

```javascript
const rawHTML = '<p>Hello <script>console.log("bad")</script></p>';

// Default sanitizer includes 'html', 'head', and 'body'
const doc = Document.parseHTML(rawHTML);
// doc.body now contains the sanitized nodes: <p>Hello </p>
preview.replaceChildren(...doc.body.childNodes);
```

> [!IMPORTANT]
> `Document.parseHTML()` parses a full HTML document, so its sanitizer also runs on implicit `<html>`, `<head>`, and `<body>` elements. With a custom `elements` allowlist (plain config object or `Sanitizer` instance) for `Document.parseHTML()` or `Document.parseHTMLUnsafe()`, you **MUST** include `'html'` and `'body'` (plus `'head'` if inspecting head content). Omitting `'html'` or `'body'` removes them with their children, leaving `doc.body` as `null` so `doc.body.childNodes` throws a `TypeError`. For a fragment allowlist for direct DOM insertion, use `element.setHTML()`.

```javascript
const customDoc = Document.parseHTML(rawHTML, {
  sanitizer: {
    // 'html' and 'body' are required here; omitting either leaves customDoc.body null
    elements: ['html', 'body', 'p', 'b', 'i', 'strong', 'em'],
    attributes: ['class']
  }
});
preview.replaceChildren(...customDoc.body.childNodes);
```

## Fallbacks & browser support for Sanitizer API

### Fallbacks & browser support for Sanitizer API

Browser support for Sanitizer API: Limited availability.
Supported by: Chrome 146 (Mar 2026), Edge 146 (Mar 2026), and Firefox 148 (Feb 2026).
Unsupported in: Safari.

If the native Sanitizer API is unavailable in your targets, load a library like **DOMPurify** only when native support is missing. Use `in` checks for feature detection so the check works in older browsers.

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

By default, DOMPurify keeps `aria-*` and `data-*` attributes (even with `ALLOWED_ATTR`) and the text content of removed elements, while the native Sanitizer strips `aria-*` and `data-*` and removes disallowed elements with content. `ALLOW_ARIA_ATTR: false`, `ALLOW_DATA_ATTR: false`, `KEEP_CONTENT: false`, and allowing `#text` make DOMPurify match native behavior. DOMPurify has no built-in option for `replaceWithChildrenElements`, so avoid it in configurations needing a matching fallback.

If the page enforces Trusted Types (`require-trusted-types-for 'script'`), assigning a string to `innerHTML` throws. `setHTML()` needs no policy, but the fallback does: pass `RETURN_TRUSTED_TYPE: true` to `DOMPurify.sanitize()` and allow its `dompurify` policy name in your `trusted-types` CSP directive.
