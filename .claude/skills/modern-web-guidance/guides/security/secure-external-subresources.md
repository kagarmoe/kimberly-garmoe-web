# Secure external subresources with Subresource Integrity, CORS, and Referrer Policy
For scripts, styles, fonts, images from third-party/external origins: Verify integrity with Subresource Integrity (`integrity` in HTML, `integrity()` in CSS `url()`), set cross-origin credentials (`crossorigin`, `cross-origin()`), and restrict `Referer` headers (`referrerpolicy`, `referrer-policy()`). For document-level Content Security Policy and outbound connection allowlists, see `security` (via `npx -y modern-web-guidance@latest retrieve "security"`) and `restrict-outbound-connections` (via `npx -y modern-web-guidance@latest retrieve "restrict-outbound-connections"`).
## 1. Generate cryptographic integrity digests for immutable assets
Subresource Integrity (SRI) makes browser execute/render external asset only if its bytes match cryptographic hash declared by application.
- Compute digests at build/release time, never from live untrusted responses: Generate integrity hashes at build/release from known-good local asset bytes (or copy package author's official digest) and hardcode them in HTML, CSS, JavaScript. Never fetch third-party URL in browser at runtime to compute its own `integrity` hash; trusts remote bytes and defeats SRI.
- Use `sha384-` by default: Format integrity metadata as `<algorithm>-<base64-digest>` with `sha384-` (recommended default), `sha512-`, `sha256-`.
- Pin external subresources to immutable, versioned URLs: Reference third-party assets with immutable, version-pinned/content-addressed URLs (like `https://cdn.example.com/ui@2.4.0/app.min.js`), not mutable URLs (`latest/app.min.js`), expose site to silent supply-chain changes and break SRI when remote file updates. For mutable third-party script updates in place (like vendor analytics tag), omit `integrity` and restrict it with Content Security Policy (`strict-dynamic` / nonces)/iframe sandboxing.
- Space-separate many digests when endpoint may serve many valid payloads: All SRI-supporting browsers implement `sha256-`, `sha384-`, and `sha512-`. If URL may return one of several known-good payloads (A/B test, staged CDN rollout, content-negotiated build), list many same-algorithm digests separated by whitespace (e.g. `integrity="sha384-variantA... sha384-variantB..."`). Browser accepts response if it matches *any* listed digest of strongest algorithm present.
- Serve cross-origin subresources with CORS headers: Browsers verify integrity of cross-origin response only when it's CORS-readable (`Access-Control-Allow-Origin: *` for anonymous requests, exact requesting origin with `Access-Control-Allow-Credentials: true` for credentialed requests).
```bash
# Generate a sha384- SRI hash at build time from a known-good local file
printf "sha384-%s\n" "$(openssl dgst -sha384 -binary app.min.js | openssl base64 -A)"
```

```javascript
// Build-time / tooling helper (Node.js 19+, Deno, Bun) to compute an SRI string from known-good local bytes
export async function computeIntegrityMetadata(bytes) {
  const rawBytes =
    typeof bytes === 'string' ? new TextEncoder().encode(bytes) : bytes;
  const digestBuffer = await crypto.subtle.digest('SHA-384', rawBytes);
  const binary = Array.from(new Uint8Array(digestBuffer), (b) =>
    String.fromCharCode(b),
  ).join('');
  return `sha384-${btoa(binary)}`;
}
```
## 2. Secure HTML scripts, stylesheets, and preloads
Set document-level `Referrer-Policy: strict-origin-when-cross-origin` HTTP response header (or `<meta name="referrer" content="strict-origin-when-cross-origin">` in `<head>`) as baseline default, so subresources/CSS `url()` omit per-request referrer modifier still strip sensitive path and query parameters on cross-origin requests. Then always set `integrity`, `crossorigin`, and `referrerpolicy` together on external `<script>`, `<link rel="stylesheet">`, `<link rel="preload">`, and `<link rel="modulepreload">`:
- `integrity="sha384-..."`: Blocks execution/application if response bytes don't match expected digest. For blocked `<link rel="stylesheet">`, `linkElement.sheet` stays `null` and `error` event fires.
- `crossorigin="anonymous"` (recommended default for public CDN assets)/`crossorigin="use-credentials"`: Required when `integrity` is set on cross-origin resource. Without `crossorigin`, browser fetches in `no-cors` mode (opaque response, cannot hash-verify) and blocks resource.
- `referrerpolicy="no-referrer"` (recommended default for third-party CDNs)/`referrerpolicy="strict-origin-when-cross-origin"`: Overrides document referrer policy to prevent leaking origin/path information in `Referer` header to third-party host.
```html
<!-- Document-level baseline referrer policy in <head> (or via Referrer-Policy HTTP header) -->
<meta name="referrer" content="strict-origin-when-cross-origin" />

<!-- External stylesheet with SRI, anonymous CORS, and no referrer -->
<link
  rel="stylesheet"
  href="https://cdn.example.com/ui@2.4.0/styles.css"
  integrity="sha384-bs0EksOYBbU/g0IAHMXbSyH1Mgw83GKn+EZlSI+VE+zVchXmSbLwhVLrPzsOWnc5"
  crossorigin="anonymous"
  referrerpolicy="no-referrer"
/>

<!-- External script with SRI, anonymous CORS, and no referrer -->
<script
  src="https://cdn.example.com/ui@2.4.0/bundle.min.js"
  integrity="sha384-oqVuAfXRKap7fdgcCY5uykM6+R9GqQ8K/uxy9rx7HNQlGYl1kPzQho1wx4JwY8wC"
  crossorigin="anonymous"
  referrerpolicy="no-referrer"
></script>
```
When fetching external subresources with `fetch()`, pass matching `integrity`, `mode`, `credentials`, and `referrerPolicy` options (digest mismatch rejects with `TypeError`):
```javascript
const response = await fetch('https://cdn.example.com/ui@2.4.0/manifest.json', {
  integrity: 'sha384-oqVuAfXRKap7fdgcCY5uykM6+R9GqQ8K/uxy9rx7HNQlGYl1kPzQho1wx4JwY8wC',
  mode: 'cors',
  credentials: 'omit',
  referrerPolicy: 'no-referrer',
});
```
## 3. Secure CSS images, fonts, and imported stylesheets with `url()` modifiers
CSS `url()` request modifiers (`cross-origin()`, `referrer-policy()`, `integrity()`) control fetch mode, referrer header, and SRI verification of CSS-loaded resources—`background-image`, `content`, `mask-image`, `border-image-source`, `filter`, `@font-face` `src`, `@import`—directly from CSS:
| Modifier function | Argument syntax & allowed values | Purpose |
|---|---|---|
| `cross-origin(<ident>)` | Unquoted keyword: `anonymous` (recommended default) or `use-credentials` | Fetches CSS resource with CORS and controls credential sending. Always include with `integrity()` on cross-origin CSS resources. |
| `referrer-policy(<ident>)` | Unquoted keyword: `no-referrer` (recommended default for third-party assets), `strict-origin-when-cross-origin`, `origin`, `same-origin`, `strict-origin`, `origin-when-cross-origin`, `no-referrer-when-downgrade`, or `unsafe-url` | Overrides document referrer policy for this CSS request. |
| `integrity("<string>")` | Quoted string: `"sha384-<base64>"` (or space-separated digests `"sha384-... sha384-..."`) | Verifies fetched CSS resource against expected cryptographic digest before rendering or applying it. |
Follow these CSS syntax and security rules for `url()` modifiers:
- Quote URL string inside `url("...")`: Request modifiers are valid only when URL inside `url(...)` is quoted `<string>` (unquoted URLs cannot use modifiers).
- Specify each modifier type at most once per `url()`: Combine `cross-origin()`, `referrer-policy()`, and `integrity()` in any order inside `url("..." ...)`, but repeating modifier type twice (like two `integrity()` modifiers) is invalid. For many hashes, space-separate them inside one `integrity("sha384-... sha384-...")` string.
- Always pair cross-origin `integrity()` with `cross-origin(anonymous)`: `@font-face` `src` and `mask-image` fetch in anonymous `cors` mode by default, but `background-image`, `content`, `border-image-source`, and `@import` default to `no-cors` (opaque response, cannot hash-verify), and external SVG `filter` defaults to `same-origin` (blocks cross-origin URLs). Include `cross-origin(anonymous)` (or `cross-origin(use-credentials)`) for consistent CORS verification over CSS properties.
- Place modifiers inside `url("...")` in `@import` and `@font-face` rules: Keep `cross-origin()`, `referrer-policy()`, and `integrity()` inside `url("..." ...)`, while keeping font descriptors like `format("woff2")` and `tech(...)` outside `url(...)`.
```css
@import url(
  "https://cdn.example.com/theme@1.2.0/tokens.css"
  cross-origin(anonymous)
  referrer-policy(no-referrer)
  integrity("sha384-bs0EksOYBbU/g0IAHMXbSyH1Mgw83GKn+EZlSI+VE+zVchXmSbLwhVLrPzsOWnc5")
);

@font-face {
  font-family: "BrandSans";
  src: url(
    "https://cdn.example.com/fonts@1.0.0/brand-sans.woff2"
    cross-origin(anonymous)
    referrer-policy(no-referrer)
    integrity("sha384-oqVuAfXRKap7fdgcCY5uykM6+R9GqQ8K/uxy9rx7HNQlGYl1kPzQho1wx4JwY8wC")
  ) format("woff2");
  font-display: swap;
}

.verified-graphic {
  background-image: url(
    "https://cdn.example.com/media@1.0.0/badge.svg"
    cross-origin(anonymous)
    referrer-policy(no-referrer)
    integrity("sha384-Iw/0p59dP96nGTzHvf2XIfqcBwBW7RM6JfOij8uZxyg5azfNaOOUW8SQy6H/hU91")
  );
}
```
## Fallback strategies
Cross-origin() for url(): Limited availability. Support: Chrome 150 (Jun 2026), Edge 150 (Jul 2026), and Safari 26.2 (Dec 2025). No support: Firefox. Referrer-policy() for url(): Limited availability. Support: Chrome 150 (Jun 2026), Edge 150 (Jul 2026), and Safari 26.2 (Dec 2025). No support: Firefox. Integrity() for url(): Limited availability. Support: Chrome 150 (Jun 2026) and Edge 150 (Jul 2026). No support: Firefox and Safari. If Baseline target lacks CSS `url()` modifiers (`cross-origin()`, `referrer-policy()`, `integrity()`), combine document-level policies with cascading CSS declarations to keep subresources functional and protected:
1. Prefer HTML `<link rel="stylesheet">` over CSS `@import` when cross-browser SRI is required: Because `subresource-integrity` and `referrer-policy` on `<link rel="stylesheet">` are widely available, load external stylesheets with `<link rel="stylesheet" href="..." integrity="sha384-..." crossorigin="anonymous" referrerpolicy="no-referrer">`, not `@import`, when integrity verification must be enforced in every browser.
2. Rely on document-level `Referrer-Policy` header/`<meta name="referrer">` from Step 2: In browsers without `referrer-policy()` inside CSS `url()`, document-level `Referrer-Policy: strict-origin-when-cross-origin` header/`<meta name="referrer" content="strict-origin-when-cross-origin">` automatically strips sensitive path and query parameters on cross-origin CSS requests.
3. Cascade separate CSS declarations for progressive enhancement: Browsers don't recognize modifier inside `url("..." ...)` discard entire declaration at CSS parse time. Declare plain `url("...")` first, then `cross-origin()` and `referrer-policy()` declaration (for browsers supporting those two but not `integrity()`), then full declaration with `integrity("sha384-...")`:
- Never put unverified `url()` inside same comma-separated `@font-face` `src` list: `src: url("font.woff2" cross-origin(anonymous) integrity("sha384-...")), url("font.woff2");` in one `src` descriptor bypasses SRI at runtime—if CDN serves tampered font fails `integrity()` check, browser treats it as load failure and falls back to second comma-separated `url("font.woff2")`. Use separate `src:` declarations so supporting browsers overwrite unverified declaration at CSS parse time and block tampered fonts at runtime.
```css
@font-face {
  font-family: "BrandSans";
  /* 1. Parse-time fallback for browsers without url() modifier support */
  src: url("https://cdn.example.com/fonts@1.0.0/brand-sans.woff2") format("woff2");
  /* 2. Parse-time fallback for browsers supporting cross-origin() and referrer-policy() */
  src: url(
    "https://cdn.example.com/fonts@1.0.0/brand-sans.woff2"
    cross-origin(anonymous)
    referrer-policy(no-referrer)
  ) format("woff2");
  /* 3. Full protection in browsers supporting cross-origin(), referrer-policy(), and integrity() */
  src: url(
    "https://cdn.example.com/fonts@1.0.0/brand-sans.woff2"
    cross-origin(anonymous)
    referrer-policy(no-referrer)
    integrity("sha384-oqVuAfXRKap7fdgcCY5uykM6+R9GqQ8K/uxy9rx7HNQlGYl1kPzQho1wx4JwY8wC")
  ) format("woff2");
  font-display: swap;
}

.verified-graphic {
  background-image: url("https://cdn.example.com/media@1.0.0/badge.svg");
  background-image: url(
    "https://cdn.example.com/media@1.0.0/badge.svg"
    cross-origin(anonymous)
    referrer-policy(no-referrer)
  );
  background-image: url(
    "https://cdn.example.com/media@1.0.0/badge.svg"
    cross-origin(anonymous)
    referrer-policy(no-referrer)
    integrity("sha384-Iw/0p59dP96nGTzHvf2XIfqcBwBW7RM6JfOij8uZxyg5azfNaOOUW8SQy6H/hU91")
  );
}
```
4. Feature-detect CSS `url()` modifier support in JavaScript with `CSS.supports()`:
```javascript
export function getCssUrlModifierSupport() {
  const supportsCrossOriginAndReferrer =
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    CSS.supports(
      'background-image',
      'url("https://example.com/a.svg" cross-origin(anonymous) referrer-policy(no-referrer))',
    );

  const supportsUrlIntegrity =
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    CSS.supports(
      'background-image',
      'url("https://example.com/a.svg" cross-origin(anonymous) referrer-policy(no-referrer) integrity("sha384-Iw/0p59dP96nGTzHvf2XIfqcBwBW7RM6JfOij8uZxyg5azfNaOOUW8SQy6H/hU91"))',
    );

  return { supportsCrossOriginAndReferrer, supportsUrlIntegrity };
}
```
