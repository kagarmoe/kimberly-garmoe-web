# Passkeys Orientation

This guide orients you to secure, framework-agnostic passkey authentication and credential management in modern web applications.

## 1. Core Prerequisites for Passkeys

Passkeys use Web Authentication API (WebAuthn). WebAuthn has strict security constraints must satisfy before implementation:
* **Secure Contexts**: WebAuthn methods (`navigator.credentials.create` and `navigator.credentials.get`) require Secure Contexts. Applications MUST run on `https://` in production, or `http://localhost` for local development.
* **Relying Party (RP) ID**: Each credential ties to RP ID (application's domain name). RP ID in server-side options MUST match current origin's domain name or be valid registrable domain suffix (e.g. `example.com` is valid for `login.example.com`). It can be authorized via Related Origin Requests (`/.well-known/webauthn`). Mismatches cause `SecurityError` exceptions on client. **DO NOT** derive `rpId` from `window.location.hostname` on client (e.g. when calling WebAuthn Signal API methods). `window.location.hostname` will not match parent-domain or related-origin RP ID configured on server. Always read `rpId` from server-provided WebAuthn options (`publicKey.rp.id` or `publicKey.rpId`) or backend API responses.

## 2. The AAGUID UX Caveat

Authenticator Attestation Globally Unique Identifier (AAGUID) is 128-bit identifier in registration attestation data. It represents authenticator model/provider (e.g. Google Password Manager, iCloud Keychain, 1Password).
* **UX Hinting Only**: Relying Parties MUST use AAGUID only for UX hints (e.g. showing provider name and icon in management list to help user).
* **No Security Dependencies**: Applications MUST NOT use AAGUID for cryptographic security or access decisions. Platform passkeys don't provide cryptographic attestation for AAGUIDs, so user agents can alter or simulate them.

## 3. Decoupled Library Recommendations

For backend FIDO2/WebAuthn options generation and signature verification, developers MUST use vetted open source libraries for each language. Don't implement cryptography by hand:
* **JavaScript/TypeScript**: SimpleWebAuthn (github.com/MasterKale/SimpleWebAuthn)
* **Python**: py_webauthn (github.com/duo-labs/py_webauthn)
* **Java**: Java WebAuthn Server (github.com/Yubico/java-webauthn-server), WebAuthn4J (github.com/webauthn4j/webauthn4j)
* **.NET**:.NET library for FIDO2 (github.com/abergs/fido2-net-lib)
* **Go**: WebAuthn Go Library (github.com/go-webauthn/webauthn)
* **Ruby**: WebAuthn Ruby (github.com/cedarcode/webauthn-ruby)
* **PHP**: WebAuthn Framework (github.com/web-auth/webauthn-framework)

### Post-Quantum (`ML-DSA`) Readiness
Keep your backend WebAuthn library and runtime current. Relying Parties must be able to negotiate and verify post-quantum **ML-DSA** passkeys (COSE IDs `-48` `ML-DSA-44`, `-49` `ML-DSA-65`, `-50` `ML-DSA-87`) as authenticators adopt them. Keep options-generation and verification algorithm allowlists in sync. Retain classical fallbacks (`-8` `EdDSA`, `-7` `ES256`, `-257` `RS256`). Ensure your credential public-key database column fits multi-kilobyte ML-DSA keys (see `passkey-registration` (via `npx -y modern-web-guidance@latest retrieve "passkey-registration"`)).

## 4. Use Case Reference Matrix

Identify matching use case below and retrieve its full implementation guide. Each use case has critical APIs (`PublicKeyCredential.parseCreationOptionsFromJSON`, `parseRequestOptionsFromJSON`, `signalAllAcceptedCredentials`, `signalCurrentUserDetails`, `signalUnknownCredential`, conditional mediation, AAGUID handling, etc.) documented only in its per-use-case guide. Do NOT skip this retrieval. On client, do NOT substitute third-party library wrappers (e.g. SimpleWebAuthn's `startAuthentication`/`startRegistration`); call native WebAuthn browser APIs directly. Section 3 library recommendations apply to **server-side** (backend FIDO2 verification) only.

Specific implementation details map to these guides:
* **Passkey Registration**: `passkey-registration` (via `npx -y modern-web-guidance@latest retrieve "passkey-registration"`) — Offering new passkey registration and promotions.
* **Passkey Conditional Create**: `passkey-conditional-create` (via `npx -y modern-web-guidance@latest retrieve "passkey-conditional-create"`) — Silently registering passkeys immediately after successful password login.
* **Passkey Authentication**: `passkey-authentication` (via `npx -y modern-web-guidance@latest retrieve "passkey-authentication"`) — Discoverable-autofill and button sign-ins.
* **Quick Sign-Ins**: `quick-sign-ins` (via `npx -y modern-web-guidance@latest retrieve "quick-sign-ins"`) — Contextual in-place sign-ins with local passkeys and saved passwords before page navigation.
* **Passkey Management**: `passkey-management` (via `npx -y modern-web-guidance@latest retrieve "passkey-management"`) — Syncing lists, renames, and deletions with password managers.
* **Passkey Reauthentication**: `passkey-reauthentication` (via `npx -y modern-web-guidance@latest retrieve "passkey-reauthentication"`) — Re-verifying returning signed-in users for sensitive steps.
