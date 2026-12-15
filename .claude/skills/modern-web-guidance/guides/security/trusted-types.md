# Prevent DOM-based XSS attacks with Trusted Types

Trusted Types prevents DOM-based Cross-Site Scripting (DOM XSS) by requiring data passed to "dangerous" browser APIs (sinks) to be a specific type, e.g., `TrustedHTML`.

Many DOM APIs (`innerHTML`, `document.write`) accept raw strings by default. A string can contain malicious script from an untrusted source and execute. Trusted Types changes this: once enabled via CSP, these sinks accept only `TrustedHTML` objects from authorized policies.

## Key Implementation Details

To use Trusted Types, follow four steps:

1. Define a security policy that sanitizes or transforms strings.
2. Use that policy to create Trusted Type objects from raw strings.
3. Use Trusted Type objects when writing to DOM sinks.
4. Enforce Trusted Types with a Content Security Policy (CSP).

### 1. Creating a Policy

A policy is a set of sanitization rules. Create it with `trustedTypes.createPolicy()`, usually delegating to a sanitizer library such as DOMPurify or application HTML escaping rules:

```javascript
import DOMPurify from 'dompurify';

const myPolicy = trustedTypes.createPolicy('sanitize-html', {
  createHTML: (input) =>
    // Return a sanitized string; createPolicy() wraps it in a TrustedHTML object.
    // Example using DOMPurify:
    DOMPurify.sanitize(input, { RETURN_TRUSTED_TYPE: false }),
});

// Example using HTML escaping (for environments without third-party sanitizers):
const escapePolicy = trustedTypes.createPolicy('escape-html', {
  createHTML: (input) =>
    String(input)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;'),
});
```

> [!WARNING]
> Character-level HTML escaping (`escapePolicy`) turns all markup into plain text and is not a context-aware HTML sanitizer. For plain text only, prefer `element.textContent` (not a Trusted Types sink). Never interpolate `escapePolicy.createHTML()` output into another HTML template string—such as an unquoted attribute (`<img src=${escaped}>`) or a URL attribute (`<a href="${escaped}">`, where entity escaping does not neutralize `javascript:` URLs). When accepting HTML markup or attributes, use a full sanitizer (`DOMPurify` or `element.setHTML()`, covered in `sanitize-untrusted-html` (via `npx -y modern-web-guidance@latest retrieve "sanitize-untrusted-html"`)).

### 2. Using the Policy

Call the policy's creation method instead of passing a string directly to a sink.

```javascript
const untrustedInput = '<p>Hello, <strong>world</strong>!</p><img src="x" onerror="alert(1)">';

// In an enforced environment, this would throw a TypeError:
// element.innerHTML = untrustedInput;

// This returns a TrustedHTML object with unsafe elements and attributes removed:
const cleanHTML = myPolicy.createHTML(untrustedInput);
// Result: "<p>Hello, <strong>world</strong>!</p><img src=\"x\">"
```

### 3. Transitioning sinks to use Trusted Types

Update each sink write to convert input to a Trusted Type object first. To find code needing updates, define a temporary `default` policy that logs sink writes with a string instead of a TrustedType.

```javascript
trustedTypes.createPolicy("default", {
  createHTML(value) {
    console.warn("String passed instead of Trusted Type.");
    return DOMPurify.sanitize(value, { RETURN_TRUSTED_TYPE: false });
  },
});
```

Common sinks that support Trusted Types include:
- HTML: `element.innerHTML`, `element.outerHTML`, `document.write()`, `element.setHTMLUnsafe()`, `Document.parseHTMLUnsafe()`
- Script: `<script>` text content, `eval()`
- ScriptURL: `<script src>`, `Worker()`, `SharedWorker()`

```javascript
// Assign the TrustedHTML object.
element.innerHTML = cleanHTML;
```

The "safe" HTML sanitization methods (`element.setHTML()` and `Document.parseHTML()`, covered in `sanitize-untrusted-html` (via `npx -y modern-web-guidance@latest retrieve "sanitize-untrusted-html"`)) do not require a Trusted Types policy; they always sanitize potential XSS attacks natively.

### 4. Enforcing Trusted Types with CSP

Roll out Trusted Types incrementally to avoid breaking the application. Full enforcement gives the strongest protection but risks site breakage if any sink write is not migrated.

#### Prerequisites

- Framework cooperation: If your framework or a third-party library that writes to DOM sinks does not produce `TrustedHTML` or `TrustedScript`, enforcement breaks that code. Audit framework support before rollout.
- Sink refactoring: Identify and refactor dangerous sinks to use your Trusted Types policies.

#### Rollout Strategy

1.  Report-Only: Roll out with `Content-Security-Policy-Report-Only`. It logs violations to your reporting endpoint without blocking writes.
    ```http
    Content-Security-Policy-Report-Only: require-trusted-types-for 'script';
    ```
2.  Enforcement: After integrating policies and violation reports drop to zero, move to full enforcement.

    ```http
    Content-Security-Policy: require-trusted-types-for 'script';
    ```

You can also restrict allowed policy names (list policy names such as `sanitize-html` or `escape-html`; include `dompurify` if your policy delegates to `DOMPurify.sanitize()`, which internally creates a `dompurify` policy; include `default` if you register a default policy during migration):

```http
Content-Security-Policy: require-trusted-types-for 'script'; trusted-types sanitize-html escape-html dompurify;
```

With this CSP, sink writes that do not use Trusted Types throw an error. Creating a Trusted Type policy with a name not listed in `trusted-types` also throws.

You can also set this CSP in a `<meta>` tag in `<head>`, though this is potentially less secure.

```html
<!-- First child of `<head>`, as earlier tags will not enforce this CSP. -->
<meta
  http-equiv="Content-Security-Policy"
  content="require-trusted-types-for 'script'; trusted-types sanitize-html escape-html dompurify;"
/>
```

## Fallback strategies

Trusted types: Newly available, Baseline since 2026-02-24.
Supported: Chrome 83 (May 2020), Edge 83 (May 2020), Firefox 148 (Feb 2026), and Safari 26 (Sep 2025).

For browsers without Trusted Types support, use a minimal "tinyfill" so code does not break while still sanitizing.

```javascript
if (!window.trustedTypes) {
  window.trustedTypes = {
    createPolicy: (name, rules) => rules,
  };
}
```

This lets you write Trusted Types code today. Supporting browsers enforce the types; older browsers still run your sanitization logic through the mock policy.

Without Trusted Types support, a browser treats `TrustedHTML` objects as strings (with the tinyfill) or lacks enforcement at the sink level.
