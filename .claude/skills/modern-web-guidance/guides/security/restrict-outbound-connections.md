# Restrict outbound network connections with Connection Allowlists

`Connection-Allowlist` (HTTP header) limits a document/worker to listed network endpoints. CSP needs separate per-resource directives (`connect-src`, `img-src`, `script-src`, `font-src`, `form-action`) and misses speculative/non-Fetch channels like `<link rel="dns-prefetch">`, `<link rel="preconnect">`, or WebRTC. `Connection-Allowlist` enforces one network-layer allowlist on **all** context outbound connections (`fetch()`, `XMLHttpRequest`, subresources, `navigator.sendBeacon()`, `<a ping>`, top-level/frame navigations, resource hints, Speculation Rules, `WebSocket`, `WebTransport`, WebRTC).

## How to implement

1. **Serialize the allowlist as an RFC 9651 Inner List `(...)`**: Format `Connection-Allowlist` (or `Connection-Allowlist-Report-Only`) as a parenthesized space-separated list. Include unquoted `response-origin` for the document/worker own origin, then double-quoted `URLPattern` strings for legitimate external endpoints (APIs, image/font CDNs, outbound `<a href>`, `<form action>`, OAuth/payment redirects). For config/`URL`-built patterns, normalize `ws:`/`wss:` to `http:`/`https:` and strip bare trailing slashes on origin-only URLs (`new URL('https://api.example.com').href` appends `/`, limiting `URLPattern` to root `/`).
2. **Scope middleware by `Sec-Fetch-Dest` and cover workers**: Browsers honor it only on document/navigation and worker script responses (`Sec-Fetch-Dest`: `document`, `iframe`, `worker`, `sharedworker`, `serviceworker`). Vary by `Sec-Fetch-Dest` and include `Vary: Sec-Fetch-Dest` so shared caches do not serve headerless responses. Serve a matching allowlist on Dedicated/Shared Worker scripts so compromised page scripts cannot exfiltrate via `worker.postMessage()`. A Service Worker fetches on cache misses/navigation preloads; set its `Connection-Allowlist` as a **superset** of all controlled document allowlists.
3. **Always configure violation reporting (`Reporting-Endpoints` and `report-to`) and support staged or dual rollout**: Define `Reporting-Endpoints`; append unquoted `; report-to=<endpoint-name>` after `)` on every policy so blocked attempts are observable. Send `Connection-Allowlist-Report-Only` alone initially, or **both** `Connection-Allowlist` (baseline enforcement) and `Connection-Allowlist-Report-Only` (stricter candidate audit) on one response. Violation reports use `"type": "connection-allowlist"` and body `{ url, connection, allowlist, disposition }`; `connection` is the blocked URL or `"webrtc"`, `disposition` is `"enforce"` or `"report"`.
4. **Account for default redirect and WebRTC blocking, and handle client errors**: By default it blocks all `3xx` redirects (`redirects=block`, even between allowlisted/same-origin URLs) and `RTCPeerConnection` traffic (`webrtc=block`). Add `; redirects=allow` only for trusted endpoint redirects (initial request must match); add `; webrtc=allow` when WebRTC is required. Wrap outbound `fetch()` in `try...catch` and handle `WebSocket` `error` events. Requests rejected with `TypeError` (`net::ERR_NETWORK_ACCESS_REVOKED`) must return a handled error state and update UI status, not cause unhandled rejections.

## Example code

```http
Vary: Sec-Fetch-Dest
Reporting-Endpoints: conn-reports="https://app.example.com/api/security-reports"
Connection-Allowlist: (response-origin "https://api.example.com" "https://realtime.example.com" "https://*.cdn.example.com/*"); report-to=conn-reports
Connection-Allowlist-Report-Only: (response-origin "https://api.example.com/v2/*"); report-to=conn-reports
```

```javascript
const ALLOWLIST_DESTS = new Set(['document', 'iframe', 'worker', 'sharedworker', 'serviceworker']);

// Normalize a config URL or URLPattern string for Connection-Allowlist:
// - Rewrites ws:// and wss:// to http:// and https:// (WebSocket matching rule).
// - Strips a bare trailing slash on origin-only URLs (e.g. from new URL(...).href)
//   so all subpaths on the origin are permitted instead of only "/".
export function normalizeAllowlistPattern(rawPattern) {
  const trimmed = String(rawPattern).trim().replace(/^ws(s?):\/\//i, 'http$1://');
  if (!/^https?:\/\//i.test(trimmed)) {
    throw new Error(`Pattern must include an http:// or https:// scheme: ${rawPattern}`);
  }
  if (/[\s,]/.test(trimmed)) {
    throw new Error(`Pattern must be a single URLPattern without spaces or commas: ${rawPattern}`);
  }
  if (/[()]/.test(trimmed)) {
    throw new Error(`Custom regex groups are rejected by Connection-Allowlist: ${rawPattern}`);
  }
  return trimmed.replace(/^(https?:\/\/[^/?#]+)\/$/i, '$1');
}

// Build an RFC 9651 Inner List value for Connection-Allowlist or Connection-Allowlist-Report-Only.
export function buildConnectionAllowlistHeader({
  allowSelf = true,
  patterns = [],
  reportTo,
  redirects = 'block',
  webrtc = 'block',
} = {}) {
  const items = allowSelf ? ['response-origin'] : [];
  for (const pattern of patterns) {
    const raw = String(pattern).trim();
    if (raw === 'response-origin') {
      if (!items.includes('response-origin')) items.push('response-origin');
      continue;
    }
    const normalized = normalizeAllowlistPattern(raw);
    items.push(`"${normalized.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`);
  }
  let header = `(${items.join(' ')})`;
  if (redirects === 'allow') header += '; redirects=allow';
  if (webrtc === 'allow') header += '; webrtc=allow';
  if (reportTo) {
    const endpointToken = String(reportTo).trim().replace(/^"+|"+$/g, '');
    header += `; report-to=${endpointToken}`;
  }
  return header;
}

// Server or middleware helper applying Connection-Allowlist and Reporting-Endpoints
// on document and worker responses.
export function setConnectionAllowlistHeaders(res, options = {}) {
  const {
    secFetchDest = 'document',
    patterns = ['https://api.example.com', 'https://realtime.example.com', 'https://*.cdn.example.com/*'],
    reportOnlyPatterns,
    reportEndpointName = 'conn-reports',
    reportEndpointUrl = 'https://app.example.com/api/security-reports',
    redirects = 'block',
    webrtc = 'block',
    reportOnly = false,
  } = options;

  const setHeader = (name, value) =>
    typeof res.setHeader === 'function' ? res.setHeader(name, value) : res.headers.set(name, value);

  if (typeof res.appendHeader === 'function') {
    res.appendHeader('Vary', 'Sec-Fetch-Dest');
  } else if (typeof res.headers?.append === 'function') {
    res.headers.append('Vary', 'Sec-Fetch-Dest');
  } else {
    setHeader('Vary', 'Sec-Fetch-Dest');
  }
  if (secFetchDest && !ALLOWLIST_DESTS.has(String(secFetchDest).toLowerCase())) return;

  setHeader('Reporting-Endpoints', `${reportEndpointName}="${reportEndpointUrl}"`);
  setHeader(
    reportOnly ? 'Connection-Allowlist-Report-Only' : 'Connection-Allowlist',
    buildConnectionAllowlistHeader({ allowSelf: true, patterns, reportTo: reportEndpointName, redirects, webrtc }),
  );

  if (!reportOnly && Array.isArray(reportOnlyPatterns)) {
    setHeader(
      'Connection-Allowlist-Report-Only',
      buildConnectionAllowlistHeader({
        allowSelf: true,
        patterns: reportOnlyPatterns,
        reportTo: reportEndpointName,
        redirects,
        webrtc,
      }),
    );
  }
}

// Client-side helper that catches blocked outbound requests gracefully without unhandled rejections.
export async function fetchWithPolicyHandling(url, { statusElement, ...fetchOptions } = {}) {
  try {
    const response = await fetch(url, fetchOptions);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const body = await response.text();
    if (statusElement) {
      statusElement.textContent = `Allowed: Loaded ${url} (${body.length} bytes).`;
    }
    return { ok: true, body, error: null };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (statusElement) {
      statusElement.textContent = `Blocked: Request to ${url} was rejected by the outbound connection policy (${message}).`;
    }
    return { ok: false, body: null, error };
  }
}
```

## Best practices

- **DO** format `Connection-Allowlist` as one RFC 9651 Inner List `(...)` of space-separated items. If a non-empty header fails top-level Structured Field parsing (e.g., missing `(...)`, single quotes `'...'`), the browser fails closed with an empty allowlist, blocking **all** outbound connections. Use `Connection-Allowlist: ()` to revoke all network access after load (local `data:`, `blob:`, `about:`, `filesystem:` remain permitted).
- **DO** omit the trailing slash on origin-wide patterns (`"https://api.example.com"`), or use a wildcard (`"https://api.example.com/*"`) so subpaths like `/v1/users` work. Strip trailing slashes from `new URL(origin).href` before serializing.
- **DO** allowlist `WebSocket` (`ws://`, `wss://`) with `"http://..."`/`"https://..."` patterns; the browser normalizes to HTTP/HTTPS before matching.
- **DO** include expected external navigation targets (`<a href>`, `<form action>`, OAuth/SSO, payment checkouts) in restricted allowlists. Default `redirects=block` blocks even same-origin `3xx` unless `; redirects=allow` is set.
- **DO NOT** quote `response-origin` or inner-list parameters (`; report-to=conn-reports`, `; redirects=allow`, `; webrtc=allow`), or separate items in `(...)` with commas.
- **DO NOT** use custom regex groups such as `(\d+)` or relative paths such as `"/api/*"`; the network-service parser rejects regex groups and patterns lacking scheme/hostname.
- **DO NOT** rely in production on experimental `<iframe connectionAllowlist="...">` or the `Allow-Connection-Allowlist-From` embedded enforcement header; shipping browsers disable embedded enforcement by default.

## Fallback strategy

Support for Connection allowlists: Limited availability.
Supported: Chrome 152 (Aug 2026), Edge 152 (Aug 2026).
Unsupported: Firefox, Safari.

`Connection-Allowlist` is enforced at the network layer via HTTP header, so client-side JS cannot polyfill it. If your Baseline target includes unsupported browsers, **pair it with a `Content-Security-Policy` (CSP) header**, or `<meta http-equiv="Content-Security-Policy">` when HTTP headers cannot be configured, for document-level fetch/subresource restrictions:

- **Additive defense-in-depth**: Supporting browsers enforce both. `Connection-Allowlist` blocks non-CSP exfiltration (`dns-prefetch`, `preconnect`, WebRTC, redirects); CSP restricts `fetch()`, subresources, `<form action>` in browsers without it.
- **Cover `form-action` and `worker-src` explicitly**: CSP `default-src` does **not** cover `<form action>`; always include `form-action`. Include `worker-src 'self'` (not `blob:`) so restricted pages cannot spawn `blob:` SharedWorkers to bypass restrictions.
- **Map allowed origins to per-resource CSP directives**: `Connection-Allowlist` uses one list and does not govern inline markup. CSP `default-src 'self'` restricts each resource type (`connect-src`, `img-src`, `style-src`, `font-src`, `script-src`) and blocks inline `<style>`/`<script>` unless hash- or nonce-authorized.
- **Include `wss://` in CSP `connect-src`**: `Connection-Allowlist` matches `wss://` against `"https://..."` patterns; cross-browser CSP `connect-src` should list `wss://` origins explicitly for WebSockets.

```http
Content-Security-Policy: default-src 'self'; connect-src 'self' https://api.example.com https://realtime.example.com wss://realtime.example.com; img-src 'self' https://*.cdn.example.com data: blob:; form-action 'self'; worker-src 'self'; object-src 'none'; base-uri 'self'; report-to conn-reports
```

```html
<!-- Document-level fallback when HTTP response headers cannot be set on static hosting -->
<meta
  http-equiv="Content-Security-Policy"
  content="default-src 'self'; connect-src 'self' https://api.example.com https://realtime.example.com wss://realtime.example.com; img-src 'self' https://*.cdn.example.com data: blob:; form-action 'self'; worker-src 'self'; object-src 'none'; base-uri 'self'"
/>
```
