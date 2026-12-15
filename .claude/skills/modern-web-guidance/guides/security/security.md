# Web Security

Guidelines for preventive web security measures, applied safely and incrementally.

NOTE: Covers browser-side web platform defenses. Applications still need server-side security, authorization, and input validation.


## Table of Contents

- When to apply this skill
- Phase 1: Quick Wins & Obvious Anti-Patterns
  - 1.1 Secure Contexts
  - 1.2 Avoid Dangerous DOM Sinks
  - 1.3 Secure Cookies
  - 1.4 Clickjacking Protection (Frame-Ancestors & X-Frame-Options)
  - 1.5 Secure Window Messaging (postMessage)
  - 1.6 Secure WebSocket Connections
- Phase 2: Discovery & Data Collection (Prerequisites)
  - 2.1 Inspect the Application
  - 2.2 Deploy Report-Only Policies
  - 2.3 Data Hygiene for Reports
  - 2.4 Automated Discovery via Browser APIs and DevTools
- Phase 3: Interpreting Results & Enforcement
  - Core enforcement
    - 3.1 Analyzing CSP Reports
    - 3.2 Enforcing Content Security Policy (CSP)
    - 3.3 Trusted Types Enforcement
    - 3.4 Cross-Origin Opener Policy (COOP)
    - 3.5 Cross-Origin Resource Policy (CORP)
    - 3.6 Cross-Origin Isolation
    - 3.7 Fetch Metadata (Resource Isolation)
  - Companion policies (deploy in parallel)
    - HTTP Strict Transport Security (HSTS)
    - X-Content-Type-Options
    - Referrer Policy
    - Permissions Policy
    - Subresource Integrity (SRI)
    - Cross-Origin Resource Sharing (CORS)
    - Clear-Site-Data (Logout)

## When to apply this skill

Choose a starting point based on the application and whether you can update its codebase directly:

- Auditing and hardening a codebase directly: Apply Phase 1 hygiene. Wire Phase 2 reporting (`Reporting-Endpoints`, `report-to`). Enforce Phase 3 headers and update `<script>`, cookies, and server middleware in one pass: `Content-Security-Policy` (nonces/hashes, `'strict-dynamic'`, `'report-sample'`, `object-src 'none'`, `base-uri 'none'`, `frame-ancestors 'none'` or `'self'`, `require-trusted-types-for 'script'`), COOP, CORP, Fetch Metadata, HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`.
- Large production site with unknown third-party dependencies: Start with Phase 1 quick wins. Deploy Phase 2 report-only headers with enforced companion policies; collect telemetry. Promote to Phase 3 enforcement.
- Greenfield app or SaaS template / framework defaults: Ship Phase 1 hygiene and Phase 3 policies by default. Configure Phase 2 reporting. Regressions surface immediately.

## Phase 1: Quick Wins & Obvious Anti-Patterns

Apply code-level hygiene and fixes that do not risk breaking the application first.

### 1.1 Secure Contexts
- DO: Deliver resources over HTTPS to protect against passive and active network attackers.
- DO: Serve a header like `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload` to force HTTPS when possible.
- TIP: In production, start with a short `max-age` (e.g., 300 seconds), increase to 1 year step by step. A misconfigured long max-age can make the site inaccessible until cache expiry in every browser that saw it.
- DO: Enable TLS 1.3 with hybrid post-quantum key exchange (`X25519MLKEM768` preferred first) on edge/CDN, origin, and edge-to-origin links. On modern TLS stacks (OpenSSL 3.5+, BoringSSL, Go 1.24+), remove legacy curve pins (e.g., `ssl_ecdh_curve`, `CurvePreferences` restricted to `P-256`/`X25519`) overriding defaults. Use `P-384` as classical fallback on controlled edge-to-origin links or 256-bit curve restrictions. On public endpoints, keep standard classical fallbacks behind `X25519MLKEM768` to avoid HelloRetryRequest round-trips or breakage for older clients.
- DO: Automate TLS certificate renewal (e.g., ACME) for rapid rotation as Web PKI moves to post-quantum certificates.

### 1.2 Avoid Dangerous DOM Sinks
- DO: Prefer `textContent` or `innerText` over `innerHTML` for text content.
- DO: Use `setHTML()` (Sanitizer API; see `sanitize-untrusted-html` (via `npx -y modern-web-guidance@latest retrieve "sanitize-untrusted-html"`)) when available to insert untrusted HTML safely without `innerHTML`.
- DO NOT: Use `innerHTML` or `setHTMLUnsafe` with untrusted or unsanitized input.
- DO: Use DOMParser or create elements programmatically (`document.createElement`) instead of concatenating HTML strings.

Dangerous sinks to grep for: `innerHTML`, `outerHTML`, `document.write`, `eval`, `setTimeout` with a string argument, `script.src`.

Code Pattern:
```javascript
// Unsafe
element.innerHTML = `Hello, ${untrustedName}!`;

// Safe
element.textContent = `Hello, ${untrustedName}!`;
```

Trusted Types enforce this pattern at runtime; deployment is CSP enforcement with breakage risk (see §3.3).

### 1.3 Secure Cookies
Configure session and application cookies securely by default via `Set-Cookie` or framework config (e.g., Astro, Express session middleware).
- DO: Name first-party session cookies with the `__Host-` prefix (`name: '__Host-session'`) for one domain. Requires `Secure` (`secure: true`), `Path=/` (`path: '/'`), no `Domain`; protects against same-site and network attackers.
- DO: Prefer the `__Secure-` prefix when `__Host-` is unsuitable. Requires `Secure`; protects against network attackers.
- DO: Set `HttpOnly` (`httpOnly: true`) on session and authentication cookies so client-side scripts cannot read them. Set `SameSite=Lax` (`sameSite: 'lax'`) explicitly for standard first-party cookies.
- DO: For third-party iframe embedding, use `SameSite=None; Secure; Partitioned`.
- DO NOT: Rely on unpartitioned `SameSite=None`; browsers systematically block these for tracking prevention.
- DO: For tamper-proof session cookies, use opaque random IDs or server-side symmetric authentication/encryption (`HMAC-SHA256`, `AES-GCM`) — already post-quantum safe and compact. Avoid asymmetrically signed cookies or JWTs: they use quantum-vulnerable classical algorithms or exceed RFC 6265's 4,096-byte limit with Base64url-encoded post-quantum signatures.

```http
Set-Cookie: __Host-session_id=value; SameSite=Lax; HttpOnly; Secure; Path=/
Set-Cookie: third_party_var=value; SameSite=None; Secure; Partitioned
```

### 1.4 Clickjacking Protection (Frame-Ancestors & X-Frame-Options)
Choose the clickjacking tier for your framing needs:
- DO (Default — no framing needed): Set `Content-Security-Policy: frame-ancestors 'none'` with `X-Frame-Options: DENY` when pages never need iframe embedding.
- DO (Same-origin framing only): Set `Content-Security-Policy: frame-ancestors 'self'` with `X-Frame-Options: SAMEORIGIN` when the application embeds its own pages in same-origin iframes.
- DO (Specific cross-origin framing required): Set `Content-Security-Policy: frame-ancestors 'self' https://trusted-partner.com` and omit `X-Frame-Options`. It cannot express cross-origin allowlists (`ALLOW-FROM` is obsolete); `DENY` or `SAMEORIGIN` blocks the embed in clients evaluating `X-Frame-Options` without `frame-ancestors`.
- DO (Arbitrary framing explicitly required): Omit `frame-ancestors` and `X-Frame-Options` only on publicly embeddable widget routes.

```http
# Default (never framed):
Content-Security-Policy: frame-ancestors 'none';
X-Frame-Options: DENY

# Same-origin framing allowed:
Content-Security-Policy: frame-ancestors 'self';
X-Frame-Options: SAMEORIGIN

# Specific cross-origin framing allowed (omit X-Frame-Options):
Content-Security-Policy: frame-ancestors 'self' https://trusted-partner.com;
```

### 1.5 Secure Window Messaging (postMessage)
If the application communicates with other origins via `window.postMessage`, strictly validate sender and receiver.
- DO: Validate `event.origin` on incoming messages by strict equality with a trusted-origin list, or use the `Origin` API for URL/element comparisons, schemeful same-site relationships, or opaque sandboxed iframe origins (see `validate-origins` (via `npx -y modern-web-guidance@latest retrieve "validate-origins"`)). Never trust wildcards (`*`), substring checks, or unverified payloads.
- DO: Specify a target origin (not wildcard `*`) for `postMessage` with sensitive data, so only the intended origin receives it.
- DO: Validate and sanitize incoming payload properties before operations or DOM sink writes. Manual JSON serialization is unnecessary; `postMessage` clones objects internally.

```javascript
// Receiver (Safe - traditional string check)
window.addEventListener('message', (event) => {
  if (event.origin !== 'https://trusted-origin.com') return;
  const data = event.data;
  if (data && data.action === 'update') {
    // Process data safely
  }
});

// Sender (Safe)
targetWindow.postMessage({ action: 'update' }, 'https://trusted-origin.com');
```

### 1.6 Secure WebSocket Connections
Browsers do not enforce CORS on WebSocket handshakes. They still attach eligible cookies to upgrade requests: `SameSite=Lax`/`SameSite=Strict` from same-site subdomains or ports, `SameSite=None` cross-site, and unattributed cookies without `Lax`-by-default. Endpoints therefore need explicit server-side `Origin` validation to prevent Cross-Site WebSocket Hijacking (CSWSH).
- DO: Use `wss://` (TLS) for non-local public endpoints. `https://` Mixed Content blocks public `ws://`, but `http://` pages and hardcoded `ws://` stay vulnerable. Reserve `ws://` for loopback development or Local Network Access exemptions (private IP literals, `.local` mDNS; see `local-network-access` (via `npx -y modern-web-guidance@latest retrieve "local-network-access"`)).
- DO: Validate `Origin` against a trusted-origin allowlist in the handshake handler (e.g., HTTP/1.1 `upgrade` or HTTP/2 Extended `CONNECT`). Reject missing or unexpected origins with HTTP `403` before completing the handshake.
- DO NOT: Rely on `Sec-Fetch-*` instead of `Origin` on WebSocket handshakes. Not all browsers send `Sec-Fetch-*` on upgrades: rejecting missing headers breaks connections; allowing them leaves those browsers unprotected. `Sec-Fetch-Site: same-site` permits untrusted subdomains.
- DO NOT: Pass authentication tokens or secrets in WebSocket query parameters (`wss://example.com/ws?token=...`) or `Sec-WebSocket-Protocol`; both leak credentials into server logs and proxies.
- DO: Authenticate WebSocket sessions with strict server-side `Origin` validation plus hardened session cookies (§1.3 — `__Host-` cookies are host-only and not sent to a WebSocket subdomain; use `__Secure-` with `Domain` or non-cookie auth), or require auth in the first `wss://` message (close after a short timeout if unauthenticated).

```javascript
import { WebSocketServer } from 'ws';

// Replace with your application's trusted origin(s)
const ALLOWED_ORIGINS = new Set(['https://app.example.com']);
// Use noServer so `ws` does not register a competing `upgrade` listener that bypasses checks.
const wss = new WebSocketServer({ noServer: true });

server.on('upgrade', (req, socket, head) => {
  // Node drops its default socket error handler on `upgrade`; prevent unhandled ECONNRESET crashes.
  socket.on('error', () => {});

  const origin = req.headers.origin;
  if (!origin || !ALLOWED_ORIGINS.has(origin)) {
    socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\nContent-Length: 0\r\n\r\n');
    return;
  }

  // Verify the hardened session cookie (§1.3) or enforce first-message auth with a short timeout.
  wss.handleUpgrade(req, socket, head, (ws) => {
    wss.emit('connection', ws, req);
  });
});
```

## Phase 2: Discovery & Data Collection (Prerequisites)

Do not blindly apply strict policies to an existing application. Collect data to understand its constraints first.

### 2.1 Inspect the Application
Gather facts before enabling anything:
- Grep for existing security headers in server config, middleware, CDN/edge config, and meta tags: `Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options`, `X-Content-Type-Options`, `Permissions-Policy`, `Cross-Origin-*`, `Access-Control-*`, `Timing-Allow-Origin`, `Reporting-Endpoints`.
- Enumerate inline scripts and styles in server-rendered templates and static HTML. They need nonces, hashes, or refactoring.
- List third-party script origins loaded by the app (analytics, ads, tag managers, CDNs). These govern `script-src` and `'strict-dynamic'` viability.
- Identify popup-dependent flows: OAuth, payment gateways, SSO. These constrain COOP choices.
- Identify cross-origin embeds and embedders: iframes the app loads, and sites embedding it. These constrain COEP/CORP/`frame-ancestors`.
- Enumerate required browser features: app or widget features (camera, geolocation, microphone, fullscreen) for `Permissions-Policy`.
- Identify dynamic dependencies: Check whether third-party scripts are versioned or update silently. This determines `SRI` viability.
- Map cross-site integrations: incoming Webhooks, cross-site APIs, or SSO redirect endpoints so `Fetch Metadata` isolation does not break them.

### 2.2 Deploy Report-Only Policies
Use "Report-Only" headers to find potential breakages before they happen.
- DO: Dry-run policies using report-only headers without enforcement. Standard headers:
  - `Content-Security-Policy-Report-Only` for CSP rules.
  - `Cross-Origin-Opener-Policy-Report-Only` for COOP isolation.
  - `Cross-Origin-Embedder-Policy-Report-Only` for COEP isolation.
  - `Document-Policy-Report-Only` for document features.
- DO: Define `Reporting-Endpoints` so violations have a destination, and reference its name in `report-to`. Recommend a `default` endpoint; it captures deprecation and crash reports automatically.
- DO: Run report-only long enough to cover real traffic patterns (typically days to weeks), not only synthetic testing.

Example headers:
```http
Reporting-Endpoints: default="https://reports.example/default", main-endpoint="https://reports.example/main"
Content-Security-Policy-Report-Only: script-src 'nonce-{RANDOM}' 'strict-dynamic' 'report-sample'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; require-trusted-types-for 'script'; report-to main-endpoint;
```

The `'strict-dynamic'`, `https:`, and `'unsafe-inline'` tokens form a backwards-compatibility ladder: modern browsers honor `'strict-dynamic'` (nonce-propagating) and ignore the rest; older ones fall back to `https:`, very old ones to `'unsafe-inline'`. Fallbacks are harmless on browsers supporting a stricter token.

Managing report false-positives: Endpoints receive false-positive reports from client-side middleware, aggressive extensions, ancient browsers, crawlers, or antivirus scanners. Focus on high-frequency patterns from modern user-agents and filter noise:
- Filter out noise: Ignore reports from old browsers with known bugs, markup injected by browser extensions or middleware (e.g., identical reports across many applications), and reports lacking debug information.
- Ignore low-volume reports: With a deployed policy, low violation volume often indicates a false positive you can safely ignore.
- Leverage `'report-sample'`: Always include `'report-sample'` in `script-src`. The browser includes the first 40 characters of the violating script or inline snippet in the report, simplifying debugging.

### 2.3 Data Hygiene for Reports
- DO NOT: Include sensitive data (PII, authentication tokens, session identifiers, query strings with secrets) in logs or violation reports. Mask or omit it at the edge before the reporting endpoint.

### 2.4 Automated Discovery via Browser APIs and DevTools
- Reporting API: Use `Reporting-Endpoints` with report-only headers (e.g., `Content-Security-Policy-Report-Only`, `Document-Policy-Report-Only`) so the browser posts violations to your server automatically.
- Browser DevTools: Use the Issues Tab in modern browsers (e.g., Chrome DevTools). It shows blocked resources, mixed content, third-party cookie deprecation warnings, and feature policy violations without codebase crawling.

## Phase 3: Interpreting Results & Enforcement

After inspecting the application or collecting report-only data, enforce policies. Phase 3 has two tracks enforced together:

- Core enforcement: high-leverage XSS and isolation defenses (`Content-Security-Policy`, Trusted Types, COOP, CORP, Fetch Metadata).
- Companion policies (deploy in parallel): low-risk headers (`Strict-Transport-Security`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Clear-Site-Data`) always enabled with core enforcement.

### Core enforcement

#### 3.1 Analyzing CSP Reports

When reviewing CSP violations, separate noise (per §2.2) from application issues. For violations from apparent incompatibility (where "Sample" or "Blocked URI" looks like a legitimate script or asset in your markup):
- Code Search: Search your codebase for the offending script source, URL, or hash across code, dynamic server templates, and static HTML.
- Console Auditing: Open the triggering page ("Document URI") in the same browser. Check developer tools/console for CSP violations while exercising application functionality (some violations trigger only on specific user interactions).

After filtering and triage, analyze reports against these common scenarios:

- Scenario: Many violations for inline scripts.
  - Condition: The app uses a framework relying on inline scripts.
  - Decision: Implement Nonces (server-rendered) or Hashes (static) before enforcement.
- Scenario: Violations for third-party analytics scripts.
  - Condition: The scripts are required.
  - Decision: Use `'strict-dynamic'` with a per-request nonce so the analytics loader can attach dependencies. Do not add the analytics origin to a URL allowlist; domain allowlists are bypassable via open redirects, JSONP, and dependency injection on that origin.
- Scenario: Trusted Types violations on specific sinks.
  - Condition: Legacy code paths still write strings to `innerHTML` and similar sinks.
  - Decision: Refactor those sinks (per §1.2) or route them through a Trusted Types policy (§3.3) before enforcement.

#### 3.2 Enforcing Content Security Policy (CSP)
When enforcing `Content-Security-Policy`, keep `Reporting-Endpoints` and `report-to` on the enforced header so regressions stay visible.

Mandatory directives to set:
- `script-src 'nonce-{RANDOM}' 'strict-dynamic' 'report-sample'` (or SHA-256/384/512 script hashes for static HTML): core CSP directive and primary XSS prevention mechanism.
- `object-src 'none'`: blocks plugin-based code execution (`<object>`, `<embed>`).
- `base-uri 'none'`: blocks `<base>` tag hijacking of relative URLs.
- `frame-ancestors 'none'` (or `'self'` for same-origin framing): prevents clickjacking with `X-Frame-Options: DENY` (or `SAMEORIGIN`; see §1.4).
- `require-trusted-types-for 'script'`: enforces Trusted Types runtime checks on DOM XSS sinks (§3.3).
- `report-to <endpoint>`: sends violation reports to the endpoint in `Reporting-Endpoints`.
- *Optional*: `form-action 'self'` prevents form submissions to attacker-controlled origins.

Enforced Header Example (CSP with reporting):
```http
Reporting-Endpoints: main-endpoint="https://reports.example/main"
Content-Security-Policy: script-src 'nonce-{RANDOM}' 'strict-dynamic' 'report-sample'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; require-trusted-types-for 'script'; report-to main-endpoint;
```

HTML for nonce-based CSP:
```html
<script nonce="{RANDOM}" src="https://example.com/script.js"></script>
```

Server / Middleware Per-Request Nonce Generation:
In SSR middleware (e.g., Node.js, Express, Astro), generate a fresh cryptographic nonce per request. Attach it to `Content-Security-Policy` and pass it into the template/SSR context so only trusted `<script>` tags receive it:

```javascript
const bytes = new Uint8Array(16);
crypto.getRandomValues(bytes);
const nonce = btoa(String.fromCharCode(...bytes));

const csp = [
  `script-src 'nonce-${nonce}' 'strict-dynamic' 'report-sample'`,
  "object-src 'none'",
  "base-uri 'none'",
  "frame-ancestors 'none'", // or "frame-ancestors 'self'" if same-origin framing is needed
  "require-trusted-types-for 'script'",
  'report-to main-endpoint',
].join('; ');

headers.set('Reporting-Endpoints', 'main-endpoint="https://reports.example/main"');
headers.set('Content-Security-Policy', csp);

// Pass the per-request nonce into your template/SSR rendering context (or replace an
// explicit placeholder token in a static template before interpolating any user data):
res.locals.nonce = nonce; // e.g., <script nonce="<%= nonce %>" src="/app.js"></script>
```

For static/cached HTML (SPAs) where a per-response nonce is impossible, use hash-based CSP. Compute each script's `sha256-` hash and list hashes in `script-src` with `'strict-dynamic' 'report-sample'`.

Avoid:
- Broad scheme or domain allowlists (e.g., `https:` alone or `script-src https://cdn.example.com` without `'strict-dynamic'`) as primary `script-src` protection; open redirects, JSONP endpoints, and dependency injection on the allowed origin bypass them easily.
- Rewriting rendered HTML with a regex (e.g., `html.replace(/<script\b.../gi, ...)`) to stamp nonces on every `<script>`. Post-processed HTML cannot distinguish developer `<script>` from untrusted `<script>` from reflected or stored HTML injection, authorizing attacker scripts under `script-src 'nonce-...'`.

#### 3.3 Trusted Types Enforcement
Trusted Types enforces source-level guidance at runtime, blocking raw string assignments to dangerous DOM sinks (`innerHTML`, `outerHTML`, `document.write`, `script.src`, `script.textContent`) unless through a named policy.

- DO: Enforce Trusted Types in `Content-Security-Policy` with `require-trusted-types-for 'script'`.
- DO: Sanitize HTML sink assignments via a named `trustedTypes.createPolicy(...)` instance (or prefer `element.setHTML()`, which sanitizes without a policy).
- DO NOT: Create a pass-through policy (e.g., `createHTML: (s) => s`) returning unsanitized input unchanged; this neutralizes Trusted Types protection.
- DO: Consult the dedicated `trusted-types` (via `npx -y modern-web-guidance@latest retrieve "trusted-types"`) guide for policy allowlisting and rollout strategies.

```javascript
const htmlPolicy = window.trustedTypes?.createPolicy('app-html', {
  createHTML(input) {
    return String(input)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },
});
```

#### 3.4 Cross-Origin Opener Policy (COOP)

Lowest risk of the three. Deploy if the app is not an OAuth provider, payment processor, or otherwise reached from an opener.

- DO: Use `Cross-Origin-Opener-Policy: same-origin-allow-popups`. It prevents opener XS-leaks attacks while allowing OAuth/payment flows *the app itself* initiates.
- DO NOT: Jump straight to `same-origin` unless you verified that no integrations rely on cross-origin `window.opener` access.

#### 3.5 Cross-Origin Resource Policy (CORP)

Set CORP explicitly per response based on embeddability. Benefits: protects resources from malicious cross-origin reads and ensures compatibility with stronger client-side isolation.

- DO: Default to `Cross-Origin-Resource-Policy: same-origin` for app-internal responses (e.g., HTML documents, internal endpoints, authenticated data, user session JSON, restricted internal scripts).
- DO: Use `same-site` for endpoints used across subdomains of the same eTLD+1.
- DO: Provide `cross-origin` only for resources created for generic embedding or widely cached delivery (e.g., static shared assets, public CDNs).

#### 3.6 Cross-Origin Isolation

Highest breakage risk. Deploy only if the application needs features relying on `SharedArrayBuffer` (e.g., WebAssembly multi-threading or shared memory architectures); otherwise skip this policy group.

- DO (Cross-browser default — COOP + COEP): Serve `Cross-Origin-Opener-Policy: same-origin` with `Cross-Origin-Embedder-Policy: require-corp` (or `credentialless` where supported). Under `require-corp`, every cross-origin subresource (images, scripts, styles, media) MUST opt in via `Cross-Origin-Resource-Policy` (`cross-origin` or `same-site`) or CORS (`crossorigin` with `Access-Control-Allow-Origin`). Embedded cross-origin `<iframe>`s must send `Cross-Origin-Resource-Policy` (`cross-origin` or `same-site`) and enforce COEP, or the browser blocks them.

```http
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
Cross-Origin-Resource-Policy: same-origin
```

Document-Isolation-Policy: Limited availability.
Supported: Chrome 137 (May 2025) and Edge 137 (May 2025).
Unsupported: Firefox and Safari.

- DO (Alternative where supported — Document-Isolation-Policy): Serve `Document-Isolation-Policy: isolate-and-credentialless` on documents requiring `SharedArrayBuffer`. It isolates at document level without severing cross-origin `window.opener` popup references or requiring embedded third-party iframes to deploy COEP, and strips cookies/credentials from non-CORS cross-origin subresource requests. Use `isolate-and-require-corp` to block subresources lacking explicit CORP or CORS opt-in.

#### 3.7 Fetch Metadata (Resource Isolation)
Server-side enforcement using `Sec-Fetch-*` request headers to reject suspicious cross-site requests. Requires the §2.1 integration mapping first.

- DO: Implement a server-side resource isolation policy that checks `Sec-Fetch-*` and rejects `cross-site` requests for non-navigational endpoints.
- DO: Reject disallowed requests *before* authentication or authorization checks, so responses do not leak timing information about resource or session existence.
- DO: Include `Vary: Sec-Fetch-Dest, Sec-Fetch-Mode, Sec-Fetch-Site` to prevent intermediate caches (CDNs) from serving cached responses to attackers.
- CAUTION: `same-site` trusts every subdomain under your eTLD+1. If any subdomain hosts user content, a legacy app, or untrusted code, drop `same-site` and accept only `same-origin` and `none`.
- CAUTION: Misconfigured checks block legitimate API requests from cross-site integrations, SSO handlers, or Webhooks. Log and test `Sec-Fetch-*` constraints beforehand.
- CAUTION: Fetch Metadata middleware does not cover WebSocket handshakes. Validate `Origin` in your WebSocket handshake handler (see §1.6).

```javascript
app.use((req, res, next) => {
  res.setHeader('Vary', 'Sec-Fetch-Dest, Sec-Fetch-Mode, Sec-Fetch-Site');

  const site = req.get('Sec-Fetch-Site');
  const mode = req.get('Sec-Fetch-Mode');
  const dest = req.get('Sec-Fetch-Dest');

  if (!site) return next(); // Fallback for legacy browsers

  if (['same-origin', 'same-site', 'none'].includes(site)) return next();

  // Allow standard navigate GET requests (link clicks)
  if (site === 'cross-site' && mode === 'navigate' && req.method === 'GET' && !['object', 'embed'].includes(dest)) {
    return next();
  }

  res.status(403).send('Forbidden');
});
```

### Companion policies (deploy in parallel)

Much lower breakage risk than core enforcement. Deploy alongside or before CSP and isolation rollouts.

#### HTTP Strict Transport Security (HSTS)
- DO: `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload` to force HTTPS.
- TIP: In production, start with a short `max-age` (e.g., 300 seconds), increase to 1 year step by step. A misconfigured long max-age can make the site inaccessible until cache expiry in every browser that saw it.

#### X-Content-Type-Options
- DO: Set `X-Content-Type-Options: nosniff` to block MIME-type sniffing.
- DO: Serve correct `Content-Type` headers for all resources (`application/javascript` for scripts, `application/json` for APIs, `text/html` for documents, etc.) so the browser can enforce `nosniff` strictly.

#### Referrer Policy
- DO: Use `Referrer-Policy: strict-origin-when-cross-origin` as a safe default.

#### Permissions Policy
- DO: Disable unused browser features (camera, geolocation, microphone) for the page and iframes with Structured Fields syntax.
- DO: When delegating features to an iframe, use the HTML `allow` attribute *in addition* to the header.
- CAUTION: Blocking a delegated feature unintentionally causes silent failures in third-party widgets (e.g., embedded video players, payment gateways). Audit third-party dependencies first.

```http
Permissions-Policy: camera=(), geolocation=(), microphone=()
```

```html
<iframe src="https://trusted-video.com/player" allow="fullscreen"></iframe>
```

#### Subresource Integrity (SRI)
- DO: Use `integrity` with a cryptographic hash (prefer `sha384`, `sha512`, `sha256`) on third-party scripts and stylesheets with `crossorigin="anonymous"`. See `secure-external-subresources` (via `npx -y modern-web-guidance@latest retrieve "secure-external-subresources"`) for SRI, CORS, and Referrer Policy on HTML/CSS subresources.
- DO: Ensure the server/CDN sends an appropriate `Access-Control-Allow-Origin` header so the browser can compute the hash.
- DO NOT: Use SRI for dynamic or unversioned assets; silent updates cause script execution to fail. SRI is strictly for immutable, versioned assets.

```html
<script src="https://cdn.example.com/lib@1.0.0.js" integrity="sha384-oqVu...Y8wC" crossorigin="anonymous"></script>
```

#### Cross-Origin Resource Sharing (CORS)
CORS is a permission grant, not a defense: it tells the browser which cross-origin reads to allow. Risk lies in excessive permissiveness.

- DO: Validate the `Origin` header on the server and set `Access-Control-Allow-Origin` dynamically to specific origins (not wildcard `*`).
- DO NOT: Use wildcard `*` for `Access-Control-Allow-Origin` if `Access-Control-Allow-Credentials: true` is required; the browser rejects the response.
- DO: Handle preflight (`OPTIONS`) requests by returning appropriate headers before processing data.

```http
Access-Control-Allow-Origin: https://trusted-app.com
Access-Control-Allow-Credentials: true
```

#### Clear-Site-Data (Logout)
- DO: Send `Clear-Site-Data: "cookies", "storage", "cache"` on logout endpoints for complete session termination. Omitting any directive leaves active session cookies, Web Storage state, or cached authenticated pages behind.

```http
Clear-Site-Data: "cookies", "storage", "cache"
```
