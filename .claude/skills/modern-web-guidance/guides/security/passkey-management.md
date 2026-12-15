# Passkey Management

This guide shows how to let users view, rename, and delete registered passkeys, while keeping saved credentials and profile details in sync between server and password managers with Signal API.

## Server-Side Operations

Your backend database layer and endpoints MUST support common CRUD actions for registered credentials and profile updates. Independent of framework, expose endpoints to:

1.  List all user credentials: Fetch `StoredPasskeyCredential` records matching signed-in user's ID. Return them with server-configured `rpId` and user's `passkeyUserId` so client never guesses `rpId` from `window.location.hostname`. Store and return every credential `id` and user `passkeyUserId` as valid unpadded Base64URL (`[A-Za-z0-9_-]`, no `=` padding, `length % 4 !== 1`), including prototype seed data and mock backends (e.g. `Buffer.from('cred-1').toString('base64url')` or `'dGVzdC1jcmVkLTE'`, never human-readable placeholders like `'passkey-1'` or `'cred_yubikey_01'`).
2.  Update credential names: Accept new custom nickname for credential ID and persist it server-side.
3.  Delete credentials: Remove credential ID from database.
4.  Update user account details: Accept updated `name` (username) and `displayName` for signed-in user's profile. Return updated profile with server `rpId` and Base64URL `passkeyUserId` so client can sync them with passkey provider.

```javascript
// Node.js routing example for credential CRUD and user profile rename
const RP_ID = 'example.com'; // Predefined server RP ID (example value; must match registration rp.id)

router.get('/api/credentials', checkUserAuthenticated, async (req, res) => {
  const credentials = await db.findCredentialsByUserId(req.user.id);
  return res.json({
    rpId: RP_ID,
    userId: req.user.passkeyUserId, // Valid unpadded Base64URL string
    credentials,
  });
});

router.put('/api/credential/:id', checkUserAuthenticated, async (req, res) => {
  const { id } = req.params;
  const { name } = req.body;
  const cred = await db.findCredentialById(id);
  if (!cred || cred.passkeyUserId !== req.user.id) {
    return res.status(404).json({ error: 'Credential not found.' });
  }
  cred.name = name;
  await db.saveCredential(cred);
  return res.json(cred);
});

router.delete('/api/credential/:id', checkUserAuthenticated, async (req, res) => {
  const { id } = req.params;
  const cred = await db.findCredentialById(id);
  if (!cred || cred.passkeyUserId !== req.user.id) {
    return res.status(404).json({ error: 'Credential not found.' });
  }
  await db.deleteCredential(id);
  return res.json({ success: true });
});

router.put('/api/user', checkUserAuthenticated, async (req, res) => {
  const { name, displayName } = req.body;
  const updatedUser = await db.updateUser(req.user.id, { name, displayName });
  return res.json({
    ...updatedUser,
    rpId: RP_ID,
    userId: updatedUser.passkeyUserId,
  });
});
```

## Client-Side Management UI

Render dedicated settings panel so users can audit and manage registered authentication options and profile details:

1.  Display saved list: Fetch list from your endpoint and render credential rows. If empty, render helpful message (e.g., "No passkeys found").
2.  Map AAGUID Metadata: Look up each passkey's `aaguid` property in your local registry to render provider details. See [Determine the passkey provider from AAGUID](#aaguid).
3.  Per-Item UI Requirements: Every row in list container MUST render:
    *   Provider Icon: AAGUID-derived image or data URI.
    *   Provider/Custom Name: AAGUID-derived name or user-renamed string.
    *   Registration Date: Database raw epoch timestamp `registeredAt`, formatted human-readable.
    *   Last Used Date: Database raw epoch timestamp `lastUsedAt`, formatted human-readable (if present).
    *   Rename Button: Triggers rename to update custom nickname on server (`PUT /api/credential/:id`). Renaming passkey nickname changes only server-side label and does NOT invoke `signalCurrentUserDetails()`.
    *   Delete Button: Triggers deletion (`DELETE /api/credential/:id`) and syncs remaining credential IDs via `signalAllAcceptedCredentials()`.
4.  User Account Rename UI:
    *   Provide control to update account username (`name`) or `displayName` (`PUT /api/user`). Immediately sync updated details with password manager via `PublicKeyCredential.signalCurrentUserDetails()`.
5.  Conditional "Create Passkey" Button:
    *   Offer prominent "Create passkey" trigger on management page. Before rendering it, page MUST feature-detect with `PublicKeyCredential.getClientCapabilities()` to verify platform authenticator support. If unsupported, hide button and encourage standard MFA enrollments instead.
    *   Allow security key registration by omitting `authenticatorSelection.authenticatorAttachment` on `navigator.credentials.create()`.

## Signal API Synchronization

Signal API lets application communicate credential states to password managers, keeping synced vaults and your database in lockstep.

> [!IMPORTANT]
> Browsers strictly validate Base64URL encoding and length (`length % 4 !== 1`, characters strictly `[A-Za-z0-9_-]`, no `=` padding) in native code. Passing human-readable placeholder or mock IDs (such as `'passkey-1'`, `'cred:01'`, or unencoded strings like `'cred_yubikey_01'`) throws `TypeError: Invalid base64url string for allAcceptedCredentialIds` on page load. Always encode mock/test IDs as genuine unpadded Base64URL (e.g. `'dGVzdC1jcmVkLTE'` or `Buffer.from('cred-1').toString('base64url')`) and validate format before invoking Signal API.

*   Use Server-Provided `rpId` (DO NOT Use `window.location.hostname`):
    *   Always pass `rpId` from your backend API, matching `rp.id` used at registration. DO NOT derive `rpId` from `window.location.hostname`: when credentials are registered to registrable parent domain (e.g. `example.com` while settings is on `accounts.example.com`) or shared via Related Origin Requests (`/.well-known/webauthn`), `window.location.hostname` will not match credential's RP ID. Sync then silently targets wrong RP ID or throws `SecurityError`.
*   Feature Detection & Parameter Encoding Rule:
    *   Always feature-detect Signal API methods before calling (`if (PublicKeyCredential.signalAllAcceptedCredentials)` and `if (PublicKeyCredential.signalCurrentUserDetails)`).
    *   All `userId` and credential ID parameters passed to Signal API methods (`signalAllAcceptedCredentials`, `signalCurrentUserDetails`) MUST be valid unpadded Base64URL strings. Validate `userId` and `allAcceptedCredentialIds` before calling so malformed IDs skip safely, not throw on load.
*   Initiating Page Load Sync:
    *   App MUST invoke `signalAllAcceptedCredentials()` automatically on management page load (e.g. in `DOMContentLoaded` listener, module init, or framework mount hook such as `useEffect`).
*   Management Updates Sync:
    *   App MUST invoke `signalAllAcceptedCredentials()` immediately in delete credential click handler after fetch.
    *   App MUST invoke `signalCurrentUserDetails()` immediately in user account rename (`name` or `displayName`) click handler after fetch.
*   Non-Fatal Error Handling (`console.warn`):
    *   Signal API calls are passive background sync and MUST NOT break UI or emit `console.error` on failure. Wrap calls in `try...catch` and log failures with `console.warn`, not `console.error`, so passive sync issues do not trigger Lighthouse Best Practices failures (`errors-in-console`) on load.

```javascript
// Client-side management synchronization ES module
import { listFetch, renameCredentialFetch, updateUserFetch, deleteFetch } from './api.js';

// Valid unpadded Base64URL: non-empty, [A-Za-z0-9_-] only, no '=' padding, length % 4 !== 1
function isValidBase64Url(value) {
  return typeof value === 'string' &&
    value.length > 0 &&
    value.length % 4 !== 1 &&
    /^[A-Za-z0-9_-]+$/.test(value);
}

async function syncAcceptedCredentials(rpId, userId, currentCredentialsList) {
  if (!window.PublicKeyCredential || !PublicKeyCredential.signalAllAcceptedCredentials) return;
  const credentialIds = currentCredentialsList.map(c => c.id); // Array of Base64URL credential ID strings
  if (!rpId || !isValidBase64Url(userId) || !credentialIds.every(isValidBase64Url)) {
    console.warn('SignalAllAcceptedCredentials skipped: server rpId and valid unpadded Base64URL userId and credential IDs are required.');
    return;
  }

  try {
    await PublicKeyCredential.signalAllAcceptedCredentials({
      rpId, // Always use the server-provided rpId; DO NOT use window.location.hostname
      userId, // Base64URL-encoded user ID from the server
      allAcceptedCredentialIds: credentialIds
    });
  } catch (e) {
    // Use console.warn instead of console.error so passive sync failures do not fail Lighthouse errors-in-console
    console.warn('SignalAllAcceptedCredentials sync warning:', e);
  }
}

async function loadManagementPanel() {
  const response = await listFetch();
  const { rpId, userId, credentials } = await response.json();
  
  renderUI(credentials);
  // Sync accepted credentials on initial load using server-provided rpId and userId
  await syncAcceptedCredentials(rpId, userId, credentials);
}

async function performDelete(credentialId) {
  const response = await deleteFetch(credentialId);
  if (response.ok) {
    const updatedResponse = await listFetch();
    const { rpId, userId, credentials } = await updatedResponse.json();
    
    renderUI(credentials);
    // Sync remaining accepted credentials after deletion
    await syncAcceptedCredentials(rpId, userId, credentials);
  }
}

// Renaming a passkey's nickname updates the server record only
async function performCredentialRename(credentialId, newCredentialName) {
  const response = await renameCredentialFetch(credentialId, { name: newCredentialName });
  if (response.ok) {
    const updatedResponse = await listFetch();
    const { credentials } = await updatedResponse.json();
    renderUI(credentials);
  }
}

// Renaming the user's account username or displayName triggers signalCurrentUserDetails
async function performUserRename(updatedName, updatedDisplayName) {
  const response = await updateUserFetch({ name: updatedName, displayName: updatedDisplayName });
  if (response.ok && window.PublicKeyCredential && PublicKeyCredential.signalCurrentUserDetails) {
    const { rpId, userId } = await response.json();
    if (!rpId || !isValidBase64Url(userId)) {
      console.warn('SignalCurrentUserDetails skipped: server rpId and valid unpadded Base64URL userId are required.');
      return;
    }
    try {
      await PublicKeyCredential.signalCurrentUserDetails({
        rpId, // Always use the server-provided rpId; DO NOT use window.location.hostname
        userId, // Base64URL-encoded user ID from the server
        name: updatedName, // Updated username
        displayName: updatedDisplayName // Updated display name
      });
    } catch (e) {
      // Use console.warn instead of console.error for passive background sync
      console.warn('SignalCurrentUserDetails sync warning:', e);
    }
  }
}

window.addEventListener('DOMContentLoaded', loadManagementPanel);
```

## Determine the passkey provider from AAGUID {: #aaguid }

AAGUID (Authenticator Attestation Globally Unique Identifier) is 128-bit identifier for authenticator model, not instance. It appears in authenticator data during registration and can identify which passkey provider (e.g. Google Password Manager, iCloud Keychain, 1Password) created credential.

Use AAGUID only to help users with passkey management. It can be modified unless cryptographically attested, which platform passkeys currently do not support.

### 1. AAGUID Registry

Community-maintained JSON mapping of AAGUIDs to provider names and icons is available at:

```
https://raw.githubusercontent.com/passkeydeveloper/passkey-authenticator-aaguids/refs/heads/main/combined_aaguid.json
```

Each entry has this schema:

```json
{
  "<aaguid-uuid>": {
    "name": "Provider Name",
    "icon_light": "data:image/png;base64,...",
    "icon_dark": "data:image/png;base64,..."
  }
}
```

### 2. Using AAGUID After Registration

After verifying registration response, read `aaguid` from registration result and look it up in registry to populate credential's `name` and `providerIcon`:

Before lookup, if `aaguid` equals `'00000000-0000-0000-0000-000000000000'`, skip registry and set `name` to fallback (e.g. device name from user agent, or "Unknown passkey provider") and `providerIcon` to `undefined`. Look up registry only for non-zeroed AAGUIDs.

```javascript
import aaguids from './aaguids.json' with { type: 'json' };

const { aaguid } = registrationInfo;
if (aaguid === '00000000-0000-0000-0000-000000000000') {
  // use the device name as the passkey provider based on
  // the information derived from the user agent string,
  // or just say "Unknown passkey provider"
} else {
  const provider = aaguids[aaguid];
  const credential = {
    // ...other fields
    aaguid,
    name: provider?.name || 'Unknown passkey provider',
    providerIcon: provider?.icon_light,
  };
}
```

## Fallback Strategies

### Passkey feature detection fallback

Baseline status for api.PublicKeyCredential.getClientCapabilities_static capability: Newly available. It's been Baseline since 2025-02-06.
Supported by: Chrome 133 (Feb 2025), Edge 133 (Feb 2025), Firefox 135 (Feb 2025), and Safari 17.4 (Mar 2024).

Load `webauthn-polyfills` so `PublicKeyCredential.getClientCapabilities()` exists wherever `PublicKeyCredential` is supported:

```js
// With a bundler (`npm install webauthn-polyfills`):
import 'webauthn-polyfills';
```

Without bundler, serve package from your origin or import from CDN such as `https://esm.sh/webauthn-polyfills@0.1.7` (pin exact version). For third-party URLs, add Subresource Integrity: `integrity` attribute on `<script>`, or import map's `integrity` field for `import`.

Before rendering "Create passkey" button, call `PublicKeyCredential.getClientCapabilities()` to verify platform authenticator support; hide button when unsupported:

```javascript
async function isPasskeySupported() {
  if (!window.PublicKeyCredential || !PublicKeyCredential.getClientCapabilities) {
    return false;
  }
  try {
    const capabilities = await PublicKeyCredential.getClientCapabilities();
    return Boolean(capabilities.passkeyPlatformAuthenticator);
  } catch {
    return false;
  }
}

const createButton = document.getElementById('create-passkey');
if (!(await isPasskeySupported())) {
  createButton.hidden = true;
}
```

### Signal API Synchronization Fallback

Browser support for Web authentication signal methods: Limited availability.
Supported by: Chrome 132 (Jan 2025), Edge 132 (Jan 2025), and Safari 26 (Sep 2025).
Unsupported in: Firefox.

WebAuthn Signal API (`webauthn-signals`) is progressive enhancement syncing server-side credential deletions and profile updates with user's password manager. Sync talks directly to browser or OS passkey provider, so no polyfill exists when your Baseline target lacks `webauthn-signals`. Gate calls behind static feature detection on `PublicKeyCredential`; unsupported browsers skip background sync safely while server-side listing, renaming, deletion, and profile updates keep working without exceptions:

```javascript
if (window.PublicKeyCredential && PublicKeyCredential.signalAllAcceptedCredentials) {
  try {
    await PublicKeyCredential.signalAllAcceptedCredentials({
      rpId, // Server-provided RP ID (never window.location.hostname)
      userId, // Valid unpadded Base64URL user ID
      allAcceptedCredentialIds: credentialIds, // Valid unpadded Base64URL credential IDs
    });
  } catch (e) {
    console.warn('SignalAllAcceptedCredentials sync warning:', e);
  }
}

if (window.PublicKeyCredential && PublicKeyCredential.signalCurrentUserDetails) {
  try {
    await PublicKeyCredential.signalCurrentUserDetails({
      rpId, // Server-provided RP ID (never window.location.hostname)
      userId, // Valid unpadded Base64URL user ID
      name: updatedName,
      displayName: updatedDisplayName,
    });
  } catch (e) {
    console.warn('SignalCurrentUserDetails sync warning:', e);
  }
}
```
