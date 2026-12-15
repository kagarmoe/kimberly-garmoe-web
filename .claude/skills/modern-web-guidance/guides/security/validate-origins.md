# Compare and validate web origins and sites

`event.origin === 'https://app.example.com'` (fixed, port-normalized literal) works for simple allowlists. String comparisons and regexes fail for arbitrary URLs, DOM link elements, cross-subdomain redirects, or sandboxed messages:

- Prefix and substring spoofing: `url.startsWith('https://app.example.com')` is bypassed by `'https://app.example.com.attacker.example'`.
- Unnormalized URLs: URLs with paths, query strings, or default ports (`'https://app.example.com:443/path'`) do not equal `'https://app.example.com'` without parsing and normalization.
- Public Suffix List mistakes: Splitting hostnames on `.` fails for multi-label public suffixes (e.g., `.co.uk`, shared hosting `.github.io`) and ignores scheme mismatches (`http:` vs. `https:`).
- Opaque `"null"` origin collisions: Sandboxed iframes (`<iframe sandbox="allow-scripts">`) and `data:` URLs serialize `event.origin` to `"null"`. `originA === originB` falsely equates unrelated opaque contexts (`"null" === "null"`).

The **`Origin` API** (`Origin.from()`, `isSameOrigin()`, `isSameSite()`, `opaque`) gives structured, spec-compliant origin and schemeful same-site comparisons via the browser URL parser and Public Suffix List.

## Choosing the right comparison for your scenario

- Use `isSameOrigin()` for strict privilege boundaries: Require exact `(scheme, host, port)` match for cross-window `postMessage` commands (e.g., embedded checkout, auth popup) or credential attachment. Even a different subdomain (`https://blog.example.com` vs. `https://app.example.com`) must be rejected so a vulnerability on one cannot control the other.
- Use `isSameSite()` for cross-subdomain navigation and link classification: Allow subdomains/ports sharing scheme and registrable domain for post-login redirect URLs (`?returnTo=https://billing.example.co.uk/orders`) or internal vs. external links. Rejects `http:` downgrades and sibling tenants on shared public suffixes (`.co.uk`, `.github.io`).
- Use `origin.opaque` and `Origin.from(event)` for opaque contexts: Reject `data:` redirects (`origin.opaque === true`). Pin the opaque `Origin` from `Origin.from(event)` for a specific `<iframe sandbox="allow-scripts">` widget whose `event.origin` serializes to `"null"`.

## 1. Verify Exact Origins for Privileged Actions (`Origin.from()` and `isSameOrigin()`)

Use `Origin.from()` to extract an `Origin` object; compare it with a trusted `Origin` via `isSameOrigin()`:

- Both sides must be `Origin` instances: `isSameOrigin(other)` and `isSameSite(other)` accept only `Origin` objects; raw strings throw `TypeError`.
- Supported `Origin.from()` inputs:
  - Serialized URL strings (e.g., `'https://app.example.com:443/path'`). Invalid URL strings—e.g., `'example'` or `'null'` serialized by `event.origin` for opaque origins—throw `TypeError`.
  - Platform objects with HTML origin-extraction steps: `Origin`, `URL`, `HTMLAnchorElement` (`<a>`), `HTMLAreaElement` (`<area>`), same-origin `Window`/`WorkerGlobalScope` (`Origin.from(self)`), and browser-dispatched `MessageEvent` (`Origin.from(event)`).
  - `Location`, `WorkerLocation`, `Document`, `Request`, and `Response` do **not** define origin-extraction steps and throw `TypeError` directly. Pass `self` (current context) or `request.url`/`response.url` instead.
- Browser-dispatched and synthetic `MessageEvent`: Real `postMessage` events carry an internal origin extractable by `Origin.from(event)`. Synthetic `new MessageEvent('message', { origin })` events in tests populate only `event.origin` and throw on `Origin.from(event)`. Fall back to `Origin.from(event.origin)` in `try...catch` for both, still rejecting invalid or `"null"` strings.

```javascript
// Replace with your application's trusted origin(s)
const TRUSTED_ORIGIN = Origin.from('https://app.example.com');

function extractOrigin(candidate) {
  try {
    return Origin.from(candidate);
  } catch (err) {
    // Synthetic new MessageEvent('message', { origin }) objects in tests lack an
    // internal browser origin; fall back to parsing candidate.origin if it is a URL.
    if (typeof MessageEvent !== 'undefined' && candidate instanceof MessageEvent) {
      return Origin.from(candidate.origin);
    }
    throw err;
  }
}

export function isTrustedSameOrigin(candidate) {
  try {
    return extractOrigin(candidate).isSameOrigin(TRUSTED_ORIGIN);
  } catch {
    // Rejects invalid URLs, "null" strings, or unsupported objects
    return false;
  }
}

window.addEventListener('message', (event) => {
  if (!isTrustedSameOrigin(event)) return;

  // Safe to process privileged commands from the verified origin
});
```

## 2. Validate Cross-Subdomain Redirects and Links (`isSameSite()`)

Use `isSameSite()` for redirect targets (e.g., `?returnTo=`) or internal links across subdomains of one registrable domain (e.g., `https://app.example.co.uk`, `https://billing.example.co.uk:8443`):

- Schemeful same-site: `https://sub.example.com` and `http://sub.example.com` are not same-site because schemes differ.
- Uses the browser **Public Suffix List**: distinct tenants on shared public suffixes (e.g., `https://tenant-a.github.io`/`https://tenant-b.github.io`, or `https://a.co.uk`/`https://b.co.uk`) evaluate `false`.

```javascript
// Replace with your application's primary origin
const APP_ORIGIN = Origin.from('https://app.example.co.uk');

export function isAllowedSameSiteUrl(candidateUrlOrElement) {
  try {
    return extractOrigin(candidateUrlOrElement).isSameSite(APP_ORIGIN);
  } catch {
    return false;
  }
}

// true: same scheme (https) and same registrable domain (example.co.uk)
isAllowedSameSiteUrl('https://billing.example.co.uk:8443/checkout');

// false: scheme downgrade (http vs. https) is rejected by schemeful same-site
isAllowedSameSiteUrl('http://billing.example.co.uk/checkout');
```

## 3. Distinguish and Pin Opaque Origins (`origin.opaque` and `Origin.from(event)`)

Sandboxed iframes (`<iframe sandbox="allow-scripts">`), `data:` URLs, and `new Origin()` produce **opaque origins** (`origin.opaque === true`). They always serialize to `"null"`, but `Origin.from(event)` extracts the sender's actual opaque origin from a browser-dispatched `MessageEvent`:

- Two messages from the same sandboxed iframe yield `Origin` objects that are `isSameOrigin()` with each other (`true`).
- Messages from **different** sandboxed iframes—or separate `Origin.from('data:...')` / `new Origin()` calls—yield distinct opaque origins evaluating `isSameOrigin()` to `false`, preventing `"null" === "null"` spoofing across unrelated opaque contexts.
- `new Origin()` creates a fresh unique opaque origin matching only itself—useful as a default deny-all sentinel before pinning an expected peer origin once on initialization.

```javascript
// Initialize with a unique opaque sentinel that matches no other origin
let pinnedSandboxOrigin = new Origin();
let isSandboxPinned = false;

export function handleSandboxedWidgetMessage(event, expectedWidgetWindow) {
  try {
    const senderOrigin = Origin.from(event);

    // Pin the opaque origin only once on initialization from the expected sandboxed iframe
    if (!isSandboxPinned && event.source === expectedWidgetWindow && event.data?.type === 'init') {
      pinnedSandboxOrigin = senderOrigin;
      isSandboxPinned = true;
    }

    // Subsequent messages from the SAME sandboxed iframe match pinnedSandboxOrigin;
    // messages from any other sandboxed iframe (also event.origin === "null") return false.
    return senderOrigin.isSameOrigin(pinnedSandboxOrigin);
  } catch {
    return false;
  }
}
```

## Best practices

- DO convert both sides of a comparison to `Origin` instances via `Origin.from()` before `isSameOrigin(other)` or `isSameSite(other)`.
- DO pass a browser-dispatched `MessageEvent` directly to `Origin.from(event)` to preserve opaque origin identity. Use `Origin.from(self)` (not `Location`/`Document`, which throw `TypeError`) for the current execution context's `Origin`.
- DO wrap `Origin.from()` calls on untrusted/runtime inputs in `try...catch`, so invalid URLs, `"null"` strings, or unsupported objects return `false` instead of throwing `TypeError`.
- DO NOT compare runtime `event.origin` or `url.origin` strings directly without first rejecting `"null"` (`origin !== 'null'`); two unrelated opaque origins both serialize to `"null"`.
- DO NOT validate origins or sites with `startsWith()`, `includes()`, `endsWith()`, or naive `.split('.')` hostname slicing.

## Fallback strategy

Origin: Limited availability.
Supported: Chrome 145 (Feb 2026), Edge 145 (Feb 2026), and Safari 26.5 (May 2026).
Unsupported: Firefox.

If your Baseline target lacks the `Origin` interface, feature-detect `'Origin' in globalThis` and fall back to `new URL()` parsing:

- Same-origin fallback (tuple origins): Extract the URL (`event.origin` for `MessageEvent`, `candidate.href` for links). Parse candidate and trusted URLs with `new URL()`, reject `"null"` (`candidateUrl.origin !== 'null'`), and compare `candidateUrl.origin === trustedUrl.origin`. Opaque origins are never same-origin with a tuple origin like `'https://app.example.com'`, so rejecting `'null'` matches `Origin.isSameOrigin()`.
- Same-site fallback (caveat): `URL` does not expose the Public Suffix List. Without `Origin`, suffix-match only against an explicit, known private registrable domain you control (verify `protocol` and exact or dot-prefixed `hostname`), or use a maintained Public Suffix List library.
- Opaque/sandboxed iframe fallback: Browsers without `Origin` expose no distinct opaque origin identity on `MessageEvent` (`event.origin` is always `"null"`). If you intentionally accept messages from a known sandboxed `<iframe sandbox="allow-scripts">`, verify `event.source === expectedWidgetWindow` (or use a dedicated `MessageChannel` `MessagePort` transferred on initialization) instead of comparing `event.origin`.

```javascript
// Replace with your trusted reference URL and known registrable domain
const TRUSTED_URL = 'https://app.example.com';
const TRUSTED_SITE_DOMAIN = 'example.com';

function extractUrlString(candidate) {
  if (typeof candidate === 'string') return candidate;
  if (typeof MessageEvent !== 'undefined' && candidate instanceof MessageEvent) {
    return candidate.origin;
  }
  if (candidate === globalThis) {
    return globalThis.location?.href ?? '';
  }
  return candidate?.href ?? '';
}

function extractOrigin(candidate) {
  try {
    return Origin.from(candidate);
  } catch (err) {
    if (typeof MessageEvent !== 'undefined' && candidate instanceof MessageEvent) {
      return Origin.from(candidate.origin);
    }
    throw err;
  }
}

export function checkSameOriginWithFallback(candidate) {
  try {
    if ('Origin' in globalThis) {
      return extractOrigin(candidate).isSameOrigin(Origin.from(TRUSTED_URL));
    }
    const candidateUrl = new URL(extractUrlString(candidate));
    const trustedUrl = new URL(TRUSTED_URL);
    return candidateUrl.origin !== 'null' && candidateUrl.origin === trustedUrl.origin;
  } catch {
    return false;
  }
}

export function checkSameSiteWithFallback(candidate) {
  try {
    if ('Origin' in globalThis) {
      return extractOrigin(candidate).isSameSite(Origin.from(TRUSTED_URL));
    }
    const candidateUrl = new URL(extractUrlString(candidate));
    const trustedUrl = new URL(TRUSTED_URL);
    return (
      candidateUrl.origin !== 'null' &&
      candidateUrl.protocol === trustedUrl.protocol &&
      (candidateUrl.hostname === TRUSTED_SITE_DOMAIN ||
        candidateUrl.hostname.endsWith(`.${TRUSTED_SITE_DOMAIN}`))
    );
  } catch {
    return false;
  }
}
```
