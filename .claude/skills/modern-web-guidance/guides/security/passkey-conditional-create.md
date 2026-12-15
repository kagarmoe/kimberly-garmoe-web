# Passkey Conditional Create (Post-Login Promotion)

Register a passkey silently for a user immediately after a successful password sign-in, reducing friction and increasing adoption.

## The Right Trigger Moment

Automatic passkey creation (Conditional Create or silent post-login promotion) MUST trigger only immediately after a successful full password sign-in.
* Do not attempt conditional creation for passwordless flows (e.g., magic links, SMS OTP, identity federation).
* With multi-factor authentication, MUST wait until all factors succeed before conditional creation.
* Ensure a valid, authenticated user session is active before creation endpoint requests.

## Implementation Steps

### 1. Abort Prior Autofill Actions
If the sign-in page uses form autofill (Conditional UI/Get), abort the active credential get call to prevent browser conflicts.
* Call `abortController.abort()` on the `AbortController` for the pending `navigator.credentials.get()` autofill request before `navigator.credentials.create()`.

### 2. Feature Detection
Check `conditionalCreate` with `PublicKeyCredential.getClientCapabilities()` for Conditional Create availability.

```javascript
const capabilities = await PublicKeyCredential.getClientCapabilities();
if (capabilities.conditionalCreate) {
  // Conditional create is available
}
```

### 3. Create a passkey with Conditional Create
* Include the predefined RP ID in `rp.id` in server registration options so `publicKey.rp.id` is populated if `PublicKeyCredential.signalUnknownCredential()` runs in Step 6; omitting `rp.id` leaves it undefined on the client.
* Populate `excludeCredentials` with the user's existing passkey credential IDs to avoid duplicates.
* Pass `mediation: 'conditional'` in `navigator.credentials.create()` options so the browser creates the passkey silently in the background or contextually without obtrusive modal dialogs.

### 4. Silent Error Handling
* Wrap the passkey creation prompt (`navigator.credentials.create`) in try/catch. MUST catch and silently ignore typical user-facing exceptions (`InvalidStateError`, `NotAllowedError`, `AbortError`) with no error UI.

### 5. Server-Side User Presence Verification
* The server verification endpoint MUST relax User Presence (UP) (`requireUserPresence: false`) ONLY for credentials from a conditional-create trigger. Keep strict presence for standard explicit creations.

### 6. Handle Failed Server Verification gracefully
* If `navigator.credentials.create()` succeeds but server verification returns a bad response (e.g., signature failure), invoke `PublicKeyCredential.signalUnknownCredential({ rpId: publicKey.rp.id, credentialId: encodedResponse.id })` to prevent orphaned credentials. Always read `rpId` from `publicKey.rp.id`; DO NOT derive it from `window.location.hostname` on the client (it can mismatch a parent-domain or related-origin RP ID).

## Code Example

```javascript
// optionsFetch and registerVerifyFetch are app-defined server endpoint requests
import { optionsFetch, registerVerifyFetch } from './api.js';

async function triggerConditionalCreate(loginAbortController) {
  const capabilities = await PublicKeyCredential.getClientCapabilities();
  if (capabilities.conditionalCreate !== true) {
    return; // Platform does not support conditional creation
  }

  // 1. Abort any active autofill conditional-get controllers to clear the WebAuthn pipeline
  loginAbortController.abort();

  // 2. Fetch creation options signaling the backend that this is a conditional request (server options must include rp.id)
  const creationOptionsJSON = await optionsFetch({ conditional: true });
  const publicKey = PublicKeyCredential.parseCreationOptionsFromJSON(creationOptionsJSON);

  let credential;
  try {
    // 3. Invoke silent credentials creation prompt
    credential = await navigator.credentials.create({ 
      publicKey,
      mediation: 'conditional' // Silent background creation mediation
    });
  } catch (e) {
    // 4. Silently swallow common WebAuthn browser exceptions
    if (['InvalidStateError', 'NotAllowedError', 'AbortError'].includes(e.name)) {
      return; 
    }
    console.error('Unexpected conditional create error:', e);
    return;
  }

  // 5. Server verification step using dedicated Try/Catch block
  let encodedResponse = credential.toJSON();
  try {
    const response = await registerVerifyFetch(encodedResponse);
    if (!response.ok) {
      // If the server verification fails, clean up using Signal API
      if (PublicKeyCredential.signalUnknownCredential) {
        await PublicKeyCredential.signalUnknownCredential({
          rpId: publicKey.rp.id, // Always use the server-provided rp.id; DO NOT use window.location.hostname
          credentialId: encodedResponse.id
        });
      }
    }
  } catch (serverErr) {
    console.error('Verification network failure:', serverErr);
    if (PublicKeyCredential.signalUnknownCredential) {
      await PublicKeyCredential.signalUnknownCredential({
        rpId: publicKey.rp.id, // Always use the server-provided rp.id; DO NOT use window.location.hostname
        credentialId: encodedResponse.id
      });
    }
  }
}
```

## Fallback Strategies

### Passkey feature detection fallback

api.PublicKeyCredential.getClientCapabilities_static capability: Newly available, Baseline since 2025-02-06.
Supported: Chrome 133 (Feb 2025), Edge 133 (Feb 2025), Firefox 135 (Feb 2025), and Safari 17.4 (Mar 2024).

Load `webauthn-polyfills` so `PublicKeyCredential.getClientCapabilities()` is available whenever `PublicKeyCredential` is supported:

```js
// With a bundler (`npm install webauthn-polyfills`):
import 'webauthn-polyfills';
```

Without a bundler, serve the package from your origin or import from a CDN like `https://esm.sh/webauthn-polyfills@0.1.7` (pin exact version). For third-party URLs, add Subresource Integrity: `integrity` on `<script>`, or an import map's `integrity` field for `import`.

### Signal API Synchronization Fallback

Web authentication signal methods: Limited availability.
Supported: Chrome 132 (Jan 2025), Edge 132 (Jan 2025), and Safari 26 (Sep 2025).
Unsupported: Firefox.

The WebAuthn Signal API (`webauthn-signals`) is a progressive optimization keeping password managers in sync with server credential state.
- Fallback Experience: Gated with `if (PublicKeyCredential.signalUnknownCredential)`. If unsupported, background verification sync is bypassed gracefully without exceptions.

### Easy JSON Serialization Fallback

api.PublicKeyCredential.parseCreationOptionsFromJSON_static capability: Newly available, Baseline since 2025-03-31.
Supported: Chrome 129 (Sep 2024), Edge 129 (Sep 2024), Firefox 119 (Oct 2023), and Safari 18.4 (Mar 2025).

Load `webauthn-polyfills` so `PublicKeyCredential.parseCreationOptionsFromJSON()` and `PublicKeyCredential.prototype.toJSON()` are available whenever `PublicKeyCredential` is supported:

```js
// With a bundler (`npm install webauthn-polyfills`):
import 'webauthn-polyfills';
```

Without a bundler, serve the package from your origin or import from a CDN like `https://esm.sh/webauthn-polyfills@0.1.7` (pin exact version). For third-party URLs, add Subresource Integrity: `integrity` on `<script>`, or an import map's `integrity` field for `import`.
