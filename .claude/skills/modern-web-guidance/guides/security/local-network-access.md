# Local Network Access

When app from `public` origin (or intranet `local` origin) connects to user's private local network (LAN printer, IoT hub, router at `192.168.1.x` or `device.local`) or local companion service (`127.0.0.1`, `[::1]`, or `localhost`), browsers gate connection behind Local Network Access (LNA) permission prompt.

LNA splits access into two granular permissions and `Permissions-Policy` tokens over IP address space lattice (`public` → `local` → `loopback`), enforcing checks only when request crosses from *less private* to *more private*:
- `local-network`: From `public` origin to `local` space (RFC 1918 private IPv4 `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, link-local `169.254.0.0/16` / `fe80::/10`, IPv6 Unique Local `fc00::/7`, and `.local` mDNS hostnames).
- `loopback-network`: From `public` or `local` origin to `loopback` space (`127.0.0.0/8`, `::1/128`, or `localhost`).

Because `localhost` (`127.0.0.1` and `[::1]`) is already most private (`loopback`) space, serving your app from `http://localhost` during development does not trigger LNA checks by default. To test LNA prompts and permission states locally without public server, either override your dev server's IPv4 and IPv6 address space to `public` with Chromium flag `--ip-address-space-overrides=127.0.0.1:8080=public,[::1]:8080=public`, or manually toggle Local network and Loopback network between `Ask`, `Allow`, and `Block` in Site settings.

MANDATORY: Serve any app that initiates local or loopback requests from Secure Context (`https://`). LNA permissions are denied automatically in insecure (`http://`) top-level contexts.

DO NOT rely on deprecated Private Network Access (PNA) preflight headers (`Access-Control-Request-Private-Network: true` / `Access-Control-Allow-Private-Network: true`). LNA enforces access via client-side permission prompts (`local-network` and `loopback-network`) with standard CORS headers (`Access-Control-Allow-Origin`) when reading cross-origin responses. PNA preflights were never enforced as blocking and are not needed as fallback. Existing servers or firmware returning `Access-Control-Allow-Private-Network: true` can keep doing so harmlessly, but do not add PNA handling to new code.

## Implementation Steps

### 1. Pre-Check Granular Permission State and Gate on User Gesture

Never fire local network or loopback requests unconditionally on page load (`DOMContentLoaded`) when permission state is `'prompt'`. Never start first permission-triggering request from Service Worker or Shared Worker: both lack attached `Document` and fail immediately unless permission is already `'granted'`.

Query `navigator.permissions.query()` for `'local-network'` or `'loopback-network'` first:
- If `state === 'granted'`, connect automatically.
- If `state === 'prompt'`, show clear UI explaining why app needs local device or companion access, and trigger request from explicit user gesture (such as button click).
- If `state === 'denied'`, render actionable remediation UI instructing user to re-enable Local Network or Loopback access in browser site settings.

```javascript
/**
 * Queries the granular Local Network Access permission for the target space.
 * @param {'local-network' | 'loopback-network'} permissionName
 */
export async function checkNetworkPermission(permissionName) {
  const status = await navigator.permissions.query({ name: permissionName });

  // Keep UI synchronized if the user changes permission in browser site settings
  status.addEventListener('change', () => {
    updatePermissionUI(permissionName, status.state);
  });

  updatePermissionUI(permissionName, status.state);
  return status.state;
}

function updatePermissionUI(permissionName, state) {
  const statusBadge = document.querySelector(`[data-permission-status="${permissionName}"]`);
  const remediationBox = document.querySelector(`[data-remediation="${permissionName}"]`);
  if (statusBadge) {
    statusBadge.textContent = state;
  }
  if (remediationBox) {
    // Show remediation instructions whenever permission is explicitly denied
    remediationBox.hidden = state !== 'denied';
  }
}
```

### 2. Declare `targetAddressSpace` in `fetch()` and `Request`

When `https://` page requests `http://` endpoint on local network or loopback interface, set `targetAddressSpace: 'local'` or `targetAddressSpace: 'loopback'` in `fetch()` or `Request` options.

Explicit `targetAddressSpace` does two critical things:
1. Mixed Content Exemption: Mixed Content checks run *before* DNS resolution. Declaring `targetAddressSpace: 'local'` (or `'loopback'`) tells browser before DNS resolution that `http://` URL (including custom DNS hostname resolving to local IP) targets local/loopback endpoint and is exempt from Mixed Content blocking after permission is granted.
2. Address Space Verification: After DNS resolution, browser verifies resolved IP belongs to declared `targetAddressSpace`. If hostname with `targetAddressSpace: 'local'` unexpectedly resolves to `public` IP, browser aborts immediately with `TypeError` network error.

```javascript
/**
 * Connects to a local network device (e.g., LAN printer or IoT hub) over HTTP.
 * Example endpoint URL is illustrative; replace with your device's address.
 */
export async function fetchLocalDeviceStatus(deviceUrl = 'http://192.168.1.100:8080/api/status') {
  const request = new Request(deviceUrl, {
    method: 'GET',
    mode: 'cors',
    // MANDATORY: Declare 'local' when targeting RFC 1918 / .local LAN addresses
    targetAddressSpace: 'local',
  });

  const response = await fetch(request);
  if (!response.ok) {
    throw new Error(`Device responded with HTTP ${response.status}`);
  }
  return response.json();
}

/**
 * Connects to a local companion daemon running on the user's loopback interface.
 * Example loopback port is illustrative; replace with your service's port.
 */
export async function fetchLoopbackDaemon(daemonUrl = 'http://127.0.0.1:45678/health') {
  const request = new Request(daemonUrl, {
    method: 'GET',
    mode: 'cors',
    // MANDATORY: Declare 'loopback' when targeting 127.0.0.1, [::1], or localhost
    targetAddressSpace: 'loopback',
  });

  const response = await fetch(request);
  if (!response.ok) {
    throw new Error(`Companion app responded with HTTP ${response.status}`);
  }
  return response.json();
}
```

### 3. Real-Time Connections with `WebSocket` and `WebTransport`

LNA restrictions also govern `WebSocket` and `WebTransport` connections:

- `WebSocket`: `WebSocket(url, protocols)` accepts only subprotocol string or array as second argument. Do not pass `{ targetAddressSpace }` options object; it throws `SyntaxError`. Instead, browser inspects `WebSocket` URL before DNS resolution: `ws://` from `https://` page is exempt from Mixed Content blocking when URL host is syntactically local or loopback—private or loopback IP literal (`ws://192.168.1.100:8080`, `ws://127.0.0.1:8080`, `ws://[::1]:8080`), `localhost` (`*.localhost`), or `.local` mDNS hostname (`ws://device.local:8080`)—and gated behind `local-network` or `loopback-network` prompt. For custom non-`.local` DNS hostname, connect over `wss://`.
- `WebTransport`: Requires `https://` (HTTP/3 over QUIC with TLS or `serverCertificateHashes` for local self-signed certificates), so it never triggers Mixed Content blocks and accepts no `targetAddressSpace` option. Browser verifies resolved IP address space and gates `transport.ready` behind `local-network` or `loopback-network` prompt.

```javascript
/**
 * Opens a WebSocket connection to a local network device (IP literal, .local, or localhost).
 */
export function openLocalWebSocket(wsUrl = 'ws://192.168.1.100:8080/stream') {
  // Pass only subprotocol string(s) as the second argument (never an options object).
  // Browsers exempt ws:// from Mixed Content when the host is a local/loopback IP literal,
  // .local, or localhost, and gate the connection on 'local-network' or 'loopback-network'.
  const socket = new WebSocket(wsUrl, ['v1.telemetry']);
  return socket;
}

/**
 * Opens a WebTransport session to a local network endpoint using a pinned self-signed certificate hash.
 */
export async function openLocalWebTransport(wtUrl = 'https://192.168.1.100:4433/wt', certSha256Bytes) {
  const transport = new WebTransport(wtUrl, {
    serverCertificateHashes: [
      {
        algorithm: 'sha-256',
        value: certSha256Bytes,
      },
    ],
  });

  // transport.ready resolves only after the user grants the 'local-network' permission
  // and rejects with WebTransportError if the permission is denied.
  await transport.ready;
  return transport;
}
```

### 4. Delegate Access to Cross-Origin Iframes via `Permissions-Policy`

By default, `local-network` and `loopback-network` allowlist `'self'`, blocking cross-origin `<iframe>` embeds from local or loopback requests. To let embedded cross-origin `<iframe>` (such as hardware setup widget or SSO frame communicating with local agent) initiate them, explicitly delegate granular permissions in `allow` attribute and/or HTTP `Permissions-Policy` header:

```html
<!-- Delegate granular local-network and loopback-network permissions to the embedded iframe -->
<iframe
  src="https://setup.partner.example.com/device-bridge"
  allow="local-network; loopback-network"
  title="Local Device Bridge">
</iframe>
```

Send `Permissions-Policy` header on top-level (embedding) document's response, not iframe's response:

```http
Permissions-Policy: local-network=(self "https://setup.partner.example.com"), loopback-network=(self "https://setup.partner.example.com")
```

## Fallback Strategies

Browser support for Local network access: Limited availability.
Supported by: Chrome 145 (Feb 2026) and Edge 145 (Feb 2026).
Unsupported in: Firefox and Safari.

If your Baseline target lacks LNA permissions and `targetAddressSpace` options, implement feature detection with progressive fallback:

1. Permission Query Fallback: Wrap `navigator.permissions.query({ name: permissionName })` in `try / catch`. If browser throws `TypeError` because `'local-network'` or `'loopback-network'` is unrecognized `PermissionName`, treat state as `'prompt'` so request still runs on explicit user click (the connection attempt triggers browser prompt where LNA is supported).
2. DO NOT query legacy combined permission name `{ name: 'local-network-access' }`. In older Chrome versions this crashes renderer process, and `try / catch` cannot prevent it. Newer Chrome treats `'local-network-access'` only as legacy alias for granular permissions.
3. Graceful Rejection Handling: Wrap `fetch()`, `WebSocket` error events, and `transport.ready` in error handlers catching `TypeError` / connection failures and presenting clear remediation: check that local device is powered on, on same network, and allowed in browser permissions.

```javascript
/**
 * Cross-browser permission check for the granular LNA permissions.
 * Never falls back to querying 'local-network-access', which crashes older Chrome versions.
 * @param {'local-network' | 'loopback-network'} permissionName
 */
export async function queryLnaPermissionSafe(permissionName) {
  if (!navigator.permissions?.query) {
    return 'prompt';
  }
  try {
    const status = await navigator.permissions.query({ name: permissionName });
    return status.state;
  } catch {
    // Unrecognized permission name; proceed on user gesture
    return 'prompt';
  }
}
```
