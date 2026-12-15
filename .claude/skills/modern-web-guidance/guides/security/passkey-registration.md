# Passkey Registration

This guide shows how to let users register passkey for their account, providing secure, phishing-resistant passwordless sign-in alternative.

## Database Requirements

To support passkey registration, your credential table must store these fields:

```typescript
export interface StoredPasskeyCredential {
  id: string; // Base64URL-encoded credential ID (unique lookup key)
  passkeyUserId: string; // Associated application user ID
  credentialPublicKey: string; // Base64URL-encoded COSE public key (or store raw COSE bytes in a BYTEA/BLOB column); size column for multi-KB ML-DSA keys
  credentialType: "public-key";
  credentialDeviceType: "singleDevice" | "multiDevice"; // Helps distinguish device-bound vs cloud-synced passkeys
  credentialBackedUp: boolean; // Boolean backup state reported by the authenticator
  aaguid: string; // Authenticator Attestation GUID
  providerIcon?: string; // Provider icon derived from the AAGUID registry (dark or light theme URLs)
  name: string; // Provider name derived from AAGUID registry
  transports: string[]; // Array of transport names (e.g. 'internal', 'hybrid') necessary for exclusion options
  lastUsedAt?: number; // Optional epoch timestamp of last sign-in
  registeredAt: number; // Registration epoch timestamp
  counter: number; // Authenticator sign-in signature counter used to prevent replay attacks
}
```

> [!IMPORTANT]
> Size `credentialPublicKey` for post-quantum keys: Use unbounded or multi-kilobyte column type (`TEXT`, `BYTEA`, or `BLOB`, not `VARCHAR(255)` or `VARBINARY(256)`). Classical `ES256` (P-256) keys are under 100 bytes; post-quantum `ML-DSA` public keys are 20x–40x larger (raw: 1,312 bytes for `ML-DSA-44`, 1,952 for `ML-DSA-65`, 2,592 for `ML-DSA-87` — up to 3.6 KB once COSE- and Base64URL-encoded).

## Server-Side

### Options Generation

Create endpoint that generates WebAuthn creation parameters. Use vetted library per category standards, not hand-rolled cryptography.

1.  Use predefined RP ID: Put predefined proper RP ID as constant string in `rp.id` so client passes `publicKey.rp.id` directly to Signal API calls.
2.  Create secure Challenge: Generate high-entropy, cryptographically secure random buffer on server, store it securely in user's session, and encode it as Base64URL for delivery.
3.  Avoid Duplicate Passkeys: Map existing pre-registered credential IDs to `excludeCredentials` to stop duplicate credentials on same passkey provider account.
4.  Enforce Discoverable Credentials: Set `requireResidentKey: true` and `residentKey: "required"` in `authenticatorSelection` for discoverable sign-ins.
5.  Configure User Verification: Set `userVerification: "preferred"` or `userVerification: "required"`. Many compliance cases (e.g., finance, healthcare) require `'required'` on creation.
6.  Determine Attachment Scope:
    - Promotion Flow: Right after password sign-in or post-signup promotion, set `authenticatorAttachment: "platform"` to enforce platform authenticator and bypass external security key prompts.
    - Management Flow: From settings or security panel supporting external security keys and platform authenticator, omit `authenticatorAttachment` entirely.
    - _Tip_: Accept `promotion: boolean` request flag to handle both flows with one endpoint.
7.  Configure Public-Key Algorithms (`pubKeyCredParams`):
    - Prefer your WebAuthn library's PQC-aware defaults over hardcoded legacy `[-7, -257]`. Authenticators pick first supported algorithm in `pubKeyCredParams` and skip unknown entries.
    - If your server library and runtime support post-quantum ML-DSA, put ML-DSA COSE algorithm IDs your backend verifies before classical fallbacks (`-8` `EdDSA`, `-7` `ES256`, `-257` `RS256`): `-49` (`ML-DSA-65`, NIST Category 3) first as recommended default, `-48` (`ML-DSA-44`, NIST Category 2) for smaller keys and signatures, `-50` (`ML-DSA-87`, NIST Category 5) for CNSA 2.0 compliance.
    - Only advertise algorithms your verification endpoint supports; keep classical fallbacks (`-7` `ES256`, `-257` `RS256`) for authenticators without ML-DSA or `EdDSA`. Keep legacy WebAuthn COSE IDs (`-8`, `-7`, `-257`) over RFC 9864 classical IDs (`-19`, `-9`) for compatibility.

```javascript
// Options generation example
// Prefer your WebAuthn server library's default algorithm list (many libraries
// prepend ML-DSA automatically when the runtime supports it). When building
// pubKeyCredParams explicitly, only include ML-DSA IDs your server verifies.
const options = {
  challenge: serverGeneratedBase64UrlChallenge, // Cryptographically random challenge
  rp: { id: "example.com", name: "Secure Application" },
  user: {
    id: userBase64UrlId, // Unique base64url string identifying the account
    name: "user@example.com",
    displayName: "Jane Doe",
  },
  pubKeyCredParams: [
    ...(serverSupportsMlDsa // Example app-defined flag; true only when your server library and runtime verify ML-DSA
      ? [
          { type: "public-key", alg: -49 }, // ML-DSA-65 (post-quantum)
          { type: "public-key", alg: -48 }, // ML-DSA-44 (post-quantum)
        ]
      : []),
    { type: "public-key", alg: -8 }, // EdDSA (Ed25519)
    { type: "public-key", alg: -7 }, // ES256 (ECDSA P-256)
    { type: "public-key", alg: -257 }, // RS256 (RSASSA-PKCS1-v1_5)
  ],
  excludeCredentials: userExistingCredentials.map((cred) => ({
    type: "public-key",
    id: cred.id,
    transports: cred.transports,
  })),
  authenticatorSelection: {
    residentKey: "required",
    requireResidentKey: true,
    userVerification: "preferred",
    ...(isPromotionFlow && { authenticatorAttachment: "platform" }),
  },
};
```

### Verification

1.  Challenge Verification: Securely verify challenge against expected session-bound challenge.
2.  Verify User Presence:
    - Ensure User Present (UP) flag in parsed authenticator data is `true`, confirming physical user presence at creation.
3.  Relaxing Verification for 'preferred':
    - When creation options used `userVerification: "preferred"`, server verification MUST set `requireUserVerification: false`. Otherwise, authenticators registering without user verification (e.g., screen lock disabled) cause spurious verification failures.
4.  Match Allowed Algorithms and Parse COSE Public Keys:
    - Pass same allowed algorithm list to verification as advertised in `pubKeyCredParams`, so negotiated ML-DSA credentials are accepted and unexpected algorithms rejected.
    - Let your server library extract COSE public key from `attestationObject` / `authenticatorData`, not `AuthenticatorAttestationResponse.getPublicKey()`. That returns `null` when browser cannot translate negotiated algorithm (such as ML-DSA) into SubjectPublicKeyInfo (SPKI) form, and `AuthenticatorAttestationResponseJSON.publicKey` from `credential.toJSON()` is omitted/`undefined`, so backend code must not rely on `response.publicKey` either.

## Client-Side Logic

1.  Gate UI on page load:
    - On load, call `PublicKeyCredential.getClientCapabilities()` and disable "Create passkey" button if `conditionalGet` or `passkeyPlatformAuthenticator` is unavailable.
2.  Invoke creation & Serialize: Decode server options with `PublicKeyCredential.parseCreationOptionsFromJSON()` and pass result to `navigator.credentials.create()`.
    - Call `credential.toJSON()` to encode `AuthenticatorAttestationResponse` as JSON-serializable object before fetching verification endpoint.
3.  Handle WebAuthn Exceptions:
    - `InvalidStateError`: matching passkey exists (matched by `excludeCredentials`).
    - `NotAllowedError`: user cancelled or timed out passkey dialog.
    - `AbortError`: operation was aborted.
    - `SecurityError`: Secure origin (HTTPS) or RP ID mismatch errors (configuration issues).
4.  Try/Catch Segregation for Signal API:
    - Wrap server verification `fetch()` in try/catch. Call `PublicKeyCredential.signalUnknownCredential({ rpId: publicKey.rp.id, credentialId: encodedResponse.id })` (gated on `if (PublicKeyCredential.signalUnknownCredential)`) when fetch fails (any `response.ok === false` or network throw).
    - Always read `rpId` from `publicKey.rp.id` in server creation options. DO NOT derive `rpId` from `window.location.hostname`: configured RP ID may be registrable parent domain (such as `example.com` on `accounts.example.com`) or use Related Origin Requests.

```javascript
// optionsFetch and registerVerifyFetch are app-defined HTTP methods
import { optionsFetch, registerVerifyFetch } from "./api.js";

async function registerPasskey(isPromotion = false) {
  // Verify passkey capability and conditional UI are available
  const capabilities = await PublicKeyCredential.getClientCapabilities();
  if (
    !capabilities.passkeyPlatformAuthenticator ||
    !capabilities.conditionalGet
  ) {
    // Hide "Create passkey" buttons and fall back to password flows instead
    showStandardPasswordFallbackUI();
    return;
  }

  const creationOptionsJSON = await optionsFetch({ promotion: isPromotion });
  const publicKey =
    PublicKeyCredential.parseCreationOptionsFromJSON(creationOptionsJSON);

  let credential;
  try {
    // passkey prompt execution
    credential = await navigator.credentials.create({ publicKey });
  } catch (err) {
    if (err.name === "InvalidStateError") {
      console.log("A passkey already exists for this account.");
      alert("A passkey already exists for this account.");
    } else if (err.name === "SecurityError") {
      console.error("Configuration RP ID or Secure Context error.");
      alert("Configuration RP ID or Secure Context error.");
    } else if (err.name === "NotAllowedError") {
      console.log("User cancelled the passkey dialog.");
    } else if (err.name === "AbortError") {
      console.log("The creation operation has been aborted.");
    }
    return; // Safe API exit, do not signal unknown for standard WebAuthn cancels
  }

  // Server Verification phase (Segregated Try/Catch)
  const encodedResponse = credential.toJSON();
  try {
    const response = await registerVerifyFetch(encodedResponse);
    if (!response.ok && PublicKeyCredential.signalUnknownCredential) {
      // Server verification failed to verify/authenticate the credential (orphaned)
      await PublicKeyCredential.signalUnknownCredential({
        rpId: publicKey.rp.id, // Always use the server-provided rp.id; DO NOT use window.location.hostname
        credentialId: encodedResponse.id, // Base64URL-encoded credential ID
      });
    }
  } catch (serverErr) {
    console.error("Server verification network failure:", serverErr);
    if (PublicKeyCredential.signalUnknownCredential) {
      await PublicKeyCredential.signalUnknownCredential({
        rpId: publicKey.rp.id, // Always use the server-provided rp.id; DO NOT use window.location.hostname
        credentialId: encodedResponse.id, // Base64URL-encoded credential ID
      });
    }
  }
}
```

## Fallback Strategies

### Signal API Synchronization Fallback

Browser support for Web authentication signal methods: Limited availability.
Supported by: Chrome 132 (Jan 2025), Edge 132 (Jan 2025), and Safari 26 (Sep 2025).
Unsupported in: Firefox.

WebAuthn Signal API (`webauthn-signals`) is progressive optimization keeping password managers in sync with server credential state.

- Fallback Experience: If `PublicKeyCredential.signalUnknownCredential` is unsupported, bypass it safely with feature detection (`if (PublicKeyCredential.signalUnknownCredential)`). Server verification then logs failure without manager updates.

### Easy JSON Serialization Fallback

Baseline status for api.PublicKeyCredential.parseCreationOptionsFromJSON_static capability: Newly available. It's been Baseline since 2025-03-31.
Supported by: Chrome 129 (Sep 2024), Edge 129 (Sep 2024), Firefox 119 (Oct 2023), and Safari 18.4 (Mar 2025).

Load `webauthn-polyfills` so `PublicKeyCredential.parseCreationOptionsFromJSON()` and `PublicKeyCredential.prototype.toJSON()` exist wherever `PublicKeyCredential` is supported:

```js
// With a bundler (`npm install webauthn-polyfills`):
import 'webauthn-polyfills';
```

Without bundler, serve package from your origin or import from CDN such as `https://esm.sh/webauthn-polyfills@0.1.7` (pin exact version). For third-party URLs, add Subresource Integrity: `integrity` attribute on `<script>`, or import map's `integrity` field for `import`.
