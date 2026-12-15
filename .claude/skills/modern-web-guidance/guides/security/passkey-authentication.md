# Passkey Authentication

Implement returning-user authentication with discoverable credentials via button triggers and browser autofill suggestions (Conditional UI).

## Server-Side

### Options Generation

Create an endpoint that generates WebAuthn request parameters with a vetted standards-compliant library.

1.  **Use predefined RP ID**: Use the proper RP ID as a constant string, included as `rpId` in returned request options so the client passes `publicKey.rpId` to Signal API calls.
2.  **Generate challenge**: Create a high-entropy, cryptographically secure random buffer, store it in the user session, and encode as Base64URL.
3.  **Discoverable Credentials mapping**: Set `allowCredentials` to `[]` to request discoverable credentials. The user need not enter a username; the passkey provider presents available accounts.
4.  **User Verification level**: Set `userVerification: "preferred"` (or `"required"` if corporate compliance policies mandate it).
    - Persist the requested `userVerification` level in the server session at the options endpoint; do not pass it back via query strings. This lets the verification endpoint enforce strict matching without client manipulation.

```javascript
// Options generation example (discoverable flow)
const options = {
  challenge: serverGeneratedBase64UrlChallenge, // High-entropy random challenge stored in session
  rpId: "example.com",
  allowCredentials: [], // Request discoverable passkeys
  userVerification: "preferred",
};

// Persist expected UV level to user session
req.session.expectedUserVerification = "preferred";
```

### Verification Endpoint

Securely verify client assertion to authenticate user:

1.  **Validate session challenge**: Strictly match client response challenge to the expected session challenge.
2.  **Enforce UV Preferences**:
    - Allow UV-less authenticators (e.g. screen locks disabled) when session `expectedUserVerification` is `"preferred"` by passing `requireUserVerification: false` to the verification library. If `"required"`, enforce biometrics/PIN strictly.
3.  **Clean Server Error 404**: If the client credential ID is absent from the database, return HTTP `404` so the client can trigger the Signal API.

## Client-Side Logic

### HTML Form Annotation

Annotate username and password inputs to use Conditional UI natively. Autocomplete tokens combine webauthn spec parameters.

Use `autofocus` on dedicated sign-in pages and sign-in dialogs so autofill options appear immediately. Do not use `autofocus` on other pages or dialogs. Do not use the `autofocus` attribute on sign-in forms embedded in a larger page. With `autofocus` on dedicated sign-in pages and dialogs, give pages a concise descriptive title and dialogs a concise descriptive accessible name.

Use `aria-describedby` with `autofocus` to give screen reader users instructions.

Give every input visible `<label>` associated via `for` and `id`. `aria-describedby` only adds description; it does not name field.

```html
<h1 id="signin-passkey">Sign In with Passkey</h1>
<!-- Autocomplete tokens must contain webauthn space-separated -->
<form id="signin-form">
  <label for="username">Username</label>
  <input
    type="text"
    id="username"
    name="username"
    aria-describedby="signin-passkey" 
    autocomplete="username webauthn"
    autofocus
    data-testid="username-field"
  />
  <label for="password">Password</label>
  <input type="password" id="password" name="password" autocomplete="current-password" />
  <button type="submit">Sign in</button>
</form>
```

### Explicit Button Flow

Trigger passkey authentication on "Sign in with passkey" click. Abort ongoing form autofill (Conditional Get) calls before the prompt.

### Conditional Mediation Flow (Form Autofill)

Activate autofill suggestions on page load to offer passkey authentication when users focus sign-in fields:

1.  **Feature detect**: Call `PublicKeyCredential.getClientCapabilities()` on load. **Skip passkey sign-in** if `conditionalGet` is unavailable.
2.  **Decode options**: Decode fetched credential JSON with `PublicKeyCredential.parseRequestOptionsFromJSON()`.
3.  **Invoke Conditional Get**: Call `navigator.credentials.get()` with `mediation: "conditional"` and an `AbortController` signal. This registers autofill silently without a dialog.
4.  **Try/Catch Exception Segregation**: Wrap `navigator.credentials.get` in try/catch:
    - `NotAllowedError`: User cancelled or timed out passkey login prompt.
    - `AbortError`: Authentication request cancelled programmatically.
5.  **Call Signal API**: Wrap server verification `fetch()` call in try/catch:
    - Show an error message so the user understands the failure.
    - Call `signalUnknownCredential()` ONLY when the server returns HTTP `404` (Credential not found) and the user is unauthenticated.
    - Always pass `rpId: publicKey.rpId` from server options. **DO NOT** derive `rpId` from `window.location.hostname` on the client: the server RP ID may be a parent domain (such as `example.com` on `login.example.com`) or use Related Origin Requests.
    - `credentialId` passed to `signalUnknownCredential()` MUST be the Base64URL-encoded ID string (e.g. `encoded.id`), NOT raw ArrayBuffer `credential.rawId`.
6.  **Encode response**: Encode `AuthenticatorAssertionResponse` with `.toJSON()` before sending to the server.

```javascript
// optionsFetch and loginVerifyFetch are app-defined HTTP methods
import { optionsFetch, loginVerifyFetch } from "./api.js";

let autofillAbortController = new AbortController();

async function initializeConditionalAutofill() {
  // Feature detect Conditional Get autofill support
  const capabilities = await PublicKeyCredential.getClientCapabilities();
  if (capabilities.conditionalGet === true) {
    const loginOptionsJSON = await optionsFetch();
    const publicKey =
      PublicKeyCredential.parseRequestOptionsFromJSON(loginOptionsJSON);

    try {
      // Initiate Conditional UI form autofill suggestions
      const credential = await navigator.credentials.get({
        publicKey,
        signal: autofillAbortController.signal,
        mediation: "conditional",
      });

      // Segregated verification fetch
      const encoded = credential.toJSON();
      const response = await loginVerifyFetch(encoded);
      if (!response.ok && response.status === 404) {
        // Note: this code path runs pre-authentication, satisfying the unauth precondition
        if (PublicKeyCredential.signalUnknownCredential) {
          await PublicKeyCredential.signalUnknownCredential({
            rpId: publicKey.rpId, // Always use the server-provided rpId; DO NOT use window.location.hostname
            credentialId: encoded.id,
          });
        }
      }
    } catch (err) {
      // Silently swallow expected client WebAuthn exceptions
      if (["NotAllowedError", "AbortError"].includes(err.name)) {
        return;
      }
      console.error("Unexpected conditional get error:", err);
    }
  }
}

async function triggerButtonAuthentication() {
  // Abort any pending Conditional Get call to prevent passkey prompt collisions
  autofillAbortController.abort();
  autofillAbortController = new AbortController(); // Reset controller for next triggers

  const loginOptionsJSON = await optionsFetch();
  const publicKey =
    PublicKeyCredential.parseRequestOptionsFromJSON(loginOptionsJSON);

  let credential;
  try {
    // Passkey explicit prompt trigger
    credential = await navigator.credentials.get({
      publicKey,
      signal: autofillAbortController.signal,
    });
  } catch (err) {
    if (err.name === "NotAllowedError") {
      console.log("User cancelled passkey login.");
    } else if (err.name === "AbortError") {
      console.log("The authentication operation was aborted.");
    }
    // Re-arm Conditional autofill Suggestions after cancelled explicit button prompts
    initializeConditionalAutofill();
    return; // Safe exit
  }

  // Segregated verification try/catch (HTTP 404 trigger)
  const encoded = credential.toJSON();
  try {
    const response = await loginVerifyFetch(encoded);
    if (!response.ok && response.status === 404) {
      // Note: this code path runs pre-authentication, satisfying the unauth precondition
      if (PublicKeyCredential.signalUnknownCredential) {
        await PublicKeyCredential.signalUnknownCredential({
          rpId: publicKey.rpId, // Always use the server-provided rpId; DO NOT use window.location.hostname
          credentialId: encoded.id, // Base64URL-encoded credential ID
        });
      }
    }
  } catch (serverErr) {
    console.error("Verification request error:", serverErr);
  }
}

// Trigger Conditional Get on load
window.addEventListener("DOMContentLoaded", initializeConditionalAutofill);
```

## Fallback Strategies

### Passkey feature detection fallback

Baseline status for the api.PublicKeyCredential.getClientCapabilities_static capability: Newly available. It's been Baseline since 2025-02-06.
Supported by: Chrome 133 (Feb 2025), Edge 133 (Feb 2025), Firefox 135 (Feb 2025), and Safari 17.4 (Mar 2024).

Load `webauthn-polyfills` so `PublicKeyCredential.getClientCapabilities()` exists wherever `PublicKeyCredential` is supported:

```js
// With a bundler (`npm install webauthn-polyfills`):
import 'webauthn-polyfills';
```

Without a bundler, serve the package from your origin or import from CDN such as `https://esm.sh/webauthn-polyfills@0.1.7` (pin exact version). For third-party URLs, add Subresource Integrity via `integrity` on `<script>` or the import map `integrity` field for `import` statements.

### Signal API Synchronization Fallback

Browser support for Web authentication signal methods: Limited availability.
Supported by: Chrome 132 (Jan 2025), Edge 132 (Jan 2025), and Safari 26 (Sep 2025).
Unsupported in: Firefox.

WebAuthn Signal API (`webauthn-signals`) is a progressive optimization keeping password managers in sync with server credentials.

- **Fallback Experience**: Gated via `if (PublicKeyCredential.signalUnknownCredential)`. If unsupported, background sync is skipped gracefully without exceptions.

### Easy JSON Serialization Fallback

Baseline status for the api.PublicKeyCredential.parseRequestOptionsFromJSON_static capability: Newly available. It's been Baseline since 2025-03-31.
Supported by: Chrome 129 (Sep 2024), Edge 129 (Sep 2024), Firefox 119 (Oct 2023), and Safari 18.4 (Mar 2025).

Load `webauthn-polyfills` so `PublicKeyCredential.parseRequestOptionsFromJSON()` and `PublicKeyCredential.prototype.toJSON()` exist wherever `PublicKeyCredential` is supported:

```js
// With a bundler (`npm install webauthn-polyfills`):
import 'webauthn-polyfills';
```

Without a bundler, serve the package from your origin, or import from a CDN such as `https://esm.sh/webauthn-polyfills@0.1.7` (pin exact version). For third-party URLs, add Subresource Integrity: `integrity` on the `<script>` tag, or an import map's `integrity` field for `import` statements.
