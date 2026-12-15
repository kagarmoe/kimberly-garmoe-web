# Quick sign-ins with immediate UI mode

Redirecting unauthenticated users to a sign-in page from "Sign in", checkout, a favorite, or a paywall loses context and causes drop-off. Immediate UI mode (`uiMode: 'immediate'` in `navigator.credentials.get()`) opens a unified browser account chooser immediately when local passkeys (`publicKey`) or saved passwords (`password: true`) exist.

Modal WebAuthn prompts always show browser UI and fall back to cross-device QR codes or security keys. Immediate UI mode fails fast with `NotAllowedError` without eligible local credentials. Authenticate returning users in place with one tap, or send them to your standard sign-in page, guest checkout, or inline login form.

## Recommended UX patterns and anti-patterns

Trigger Immediate UI mode in a user-initiated handler (transient user activation required) at clear intent **right before** navigating away. On success, complete the intent immediately by updating the page or moving to the authenticated destination. On `NotAllowedError`, show a sign-in or registration flow that can finish it afterward.

Potential use cases:

- **Header sign-in link or button interception**: Intercept clicks on a global "Sign in" link (`event.preventDefault()`) to authenticate returning users immediately. On `NotAllowedError`, go to the dedicated sign-in page.
- **Dynamic sign-in before checkout**: On "Proceed to checkout", authenticate returning shoppers with one tap to land on shipping and payment. On fallback, go to standard sign-in or guest checkout.
- **Inline sign-in for micro-actions (Favorite, Like, Bookmark, Save)**: Authenticate in place on a signed-out micro-action click and finish the action immediately (e.g. toggle `aria-pressed="true"`). On fallback, open a login modal or sign-in page with a return URL.
- **In-article soft paywalls**: Authenticate readers in place on "Continue reading with your account" banners. On fallback, expand an inline sign-in or registration form.

Anti-patterns to avoid:

- **DO NOT use Immediate UI mode on a dedicated sign-in page**: Never attach `uiMode: 'immediate'` to the primary "Sign in" or "Sign in with a passkey" button there. Users arrive without local credentials or to use a cross-device passkey (QR) or security key; Immediate UI mode suppresses those options and throws `NotAllowedError`, a dead end. Use Conditional UI (`mediation: 'conditional'` with `autocomplete="username webauthn"`) on form inputs plus a standard modal `navigator.credentials.get({ publicKey })` button there (see `passkey-authentication` via `npx -y modern-web-guidance@latest retrieve "passkey-authentication"`).
- **DO NOT use Immediate UI mode for step-up reauthentication**: Never use `uiMode: 'immediate'` to reauthenticate a signed-in user before sensitive operations (changing a password, updating a shipping address, editing saved payment methods, adding a passkey). Reauthentication must restrict the prompt to the signed-in user's credentials via a non-empty `allowCredentials` list; Immediate UI mode rejects that with `NotAllowedError`, while omitting it lets the user pick another account. Follow `passkey-reauthentication` (via `npx -y modern-web-guidance@latest retrieve "passkey-reauthentication"`).

## Privacy and security constraints

Browsers enforce strict rules when `uiMode: 'immediate'` is requested:

- **Transient user activation is required**: Call `navigator.credentials.get({ uiMode: 'immediate' })` (MUST) in a user-initiated event handler (e.g. `click` on `<button>` or `<a>`) to prevent silent credential probing. Never call it automatically on page load (`DOMContentLoaded`); calling the API does not consume the activation.
- **Do not pass a non-empty `allowCredentials` list**: Do **NOT** populate `publicKey.allowCredentials` with `uiMode: 'immediate'`. Browsers reject such requests immediately with `NotAllowedError`, preventing credential-ID probing to infer prior visits or track users across sessions.
- **Do not pass an `AbortSignal` (`signal`)**: Do **NOT** set `signal` with `uiMode: 'immediate'`; browsers disallow programmatic dismissal of the immediate dialog. If the page runs background Conditional UI (`mediation: 'conditional'`), abort its `AbortController` before Immediate UI mode; omit `signal` from the immediate request.
- **Incognito and private browsing sessions**: Incognito or private windows always reject with `NotAllowedError`, keeping private sessions indistinguishable from sessions without local credentials.

## Server-side setup

### Options generation endpoint

Expose an endpoint that generates discoverable WebAuthn request options for unauthenticated visitors:

1. **Include the server's predefined `rpId`**: Set `rpId` explicitly in request options, matching the passkey registration RP ID, so the client can pass `publicKey.rpId` directly to Signal API calls.
2. **Generate a session-bound challenge**: Create a cryptographically random challenge buffer, store it in the server session, and encode it as Base64URL.
3. **Persist user verification preference**: Set `userVerification: 'preferred'` and store `expectedUserVerification: 'preferred'` in the session.
4. **Omit `allowCredentials`**: Do not include a non-empty `allowCredentials` list for Immediate UI mode; browsers reject non-empty allowlists with `NotAllowedError`.

```javascript
// Server-side options generation example (/api/login/options)
router.post('/api/login/options', (req, res) => {
  const options = {
    challenge: serverGeneratedBase64UrlChallenge, // High-entropy random challenge stored in session
    rpId: 'example.com',
    userVerification: 'preferred',
  };

  req.session.challenge = options.challenge;
  req.session.expectedUserVerification = 'preferred';
  return res.json(options);
});
```

### Dual credential verification endpoints

`navigator.credentials.get({ password: true, publicKey, uiMode: 'immediate' })` can resolve with a passkey (`PublicKeyCredential`) or saved password (`PasswordCredential`). Provide handlers for both:

1. **WebAuthn assertion verification (`/api/login/verify`)**: Verify the assertion against the session challenge and stored public key. If the credential ID is not in the database, return HTTP `404` so the client can notify the password manager via `PublicKeyCredential.signalUnknownCredential()`.
2. **Password verification (`/api/login/password`)**: Verify `username` (`cred.id`) and `password` (`cred.password`) against the user database. Establish an authenticated session.

## Client-side implementation

### Unified credential request

1. **Request both passkeys and passwords**: Decode server options with `PublicKeyCredential.parseRequestOptionsFromJSON()`. Call `navigator.credentials.get()` in a user-initiated click handler with `password: true`, `publicKey`, and `uiMode: 'immediate'` (no `signal`).
2. **Branch verification by `cred.type`**:
    - If `cred.type === 'public-key'`, serialize with `cred.toJSON()` and POST to `/api/login/verify`. On HTTP `404`, call `PublicKeyCredential.signalUnknownCredential({ rpId: publicKey.rpId, credentialId: encoded.id })`. Always use `publicKey.rpId` from server options; **DO NOT** derive or fall back to `window.location.hostname`, since the RP ID may be a registrable parent domain (e.g. `example.com` on `shop.example.com`) or use Related Origin Requests.
    - If `cred.type === 'password'`, POST `{ username: cred.id, password: cred.password }` to your password verification endpoint.
3. **Handle `NotAllowedError` when no local credentials exist**: Catch `NotAllowedError` (thrown without local passkeys or saved passwords, or when the user dismisses the chooser). Transition to your standard sign-in flow (e.g. inline sign-in dialog or `/signin` with return URL). When revealing a fallback form or dialog in place, move focus to its first control and announce via a polite live region (`role="status"`).
4. **Restore focus and announce in-place sign-in completion**: When authentication or fallback submission hides the sign-in trigger or inline form, restore focus to the originating action control or a surviving authenticated header control so focus does not drop to `document.body`. Announce authenticated state in a status live region (`role="status"`).

```javascript
let isAuthenticating = false;

async function authenticateWithImmediateUi() {
  const optionsResponse = await fetch('/api/login/options', { method: 'POST' });
  if (!optionsResponse.ok) {
    throw new Error('Failed to fetch authentication options');
  }
  const optionsJSON = await optionsResponse.json();
  const publicKey = PublicKeyCredential.parseRequestOptionsFromJSON(optionsJSON);

  // MANDATORY: Request both password and publicKey with uiMode: 'immediate' and NO signal parameter
  const cred = await navigator.credentials.get({
    password: true,
    publicKey,
    uiMode: 'immediate',
  });

  if (!cred) {
    throw new DOMException('No credential returned', 'NotAllowedError');
  }

  if (cred.type === 'public-key') {
    const encoded = cred.toJSON();
    const verifyResponse = await fetch('/api/login/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(encoded),
    });

    if (verifyResponse.status === 404) {
      if (PublicKeyCredential.signalUnknownCredential) {
        await PublicKeyCredential.signalUnknownCredential({
          rpId: publicKey.rpId, // Always use the server-provided rpId; DO NOT use window.location.hostname
          credentialId: encoded.id, // Base64URL-encoded credential ID string
        });
      }
      throw new Error('Passkey credential is no longer recognized by the server');
    }

    if (!verifyResponse.ok) {
      throw new Error('Passkey verification failed');
    }
    return await verifyResponse.json();
  }

  if (cred.type === 'password') {
    const verifyResponse = await fetch('/api/login/password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: cred.id,
        password: cred.password,
      }),
    });

    if (!verifyResponse.ok) {
      throw new Error('Password verification failed');
    }
    return await verifyResponse.json();
  }

  throw new Error(`Unsupported credential type: ${cred.type}`);
}

// Example: Intercepting an inline micro-action (Favorite button) or Header Sign-in click
const favoriteButton = document.getElementById('favorite-btn');

favoriteButton.addEventListener('click', async (event) => {
  event.preventDefault();
  if (isAuthenticating) return;

  // If already signed in, toggle the micro-action state immediately
  if (document.body.dataset.signedIn === 'true') {
    const nextPressed = favoriteButton.getAttribute('aria-pressed') !== 'true';
    favoriteButton.setAttribute('aria-pressed', String(nextPressed));
    return;
  }

  isAuthenticating = true;
  try {
    const user = await authenticateWithImmediateUi();
    // Complete the user's intended action immediately, restore focus so hiding
    // sign-in UI does not drop focus to document.body, and announce status
    document.body.dataset.signedIn = 'true';
    favoriteButton.setAttribute('aria-pressed', 'true');
    updateHeaderUserState(user);
    favoriteButton.focus();
  } catch (err) {
    if (err.name === 'NotAllowedError') {
      // No local credentials available or user dismissed dialog:
      // reveal fallback sign-in UI (moving focus to its first input) or redirect with return URL
      showFallbackSignInUi({ returnAction: 'favorite', returnFocusEl: favoriteButton });
      return;
    }
    console.error('Authentication error:', err);
  } finally {
    isAuthenticating = false;
  }
});
```

## Fallback strategies

### Immediate UI mode fallback

- **Progressive enhancement experience**: Treat `uiMode: 'immediate'` as progressive enhancement. Do not infer support from browser name/version; the reliable signal is `capabilities.immediateGet` via `PublicKeyCredential.getClientCapabilities()`. **MANDATORY**: Check it before `navigator.credentials.get({ uiMode: 'immediate' })`; browsers that do not recognize it ignore the unknown key and open a blocking modal passkey and QR dialog. When falsy or rejected with `NotAllowedError`, fall back to your standard sign-in flow (e.g. inline modal or `/signin` with return URL). Unsupported browsers show existing flow unchanged:

```javascript
async function isImmediateUiSupported() {
  if (!window.PublicKeyCredential || !PublicKeyCredential.getClientCapabilities) {
    return false;
  }
  try {
    const capabilities = await PublicKeyCredential.getClientCapabilities();
    return Boolean(capabilities?.immediateGet);
  } catch {
    return false;
  }
}

async function authenticateWithImmediateUi() {
  // MANDATORY: Check immediateGet support so unsupported browsers do not open a modal QR dialog
  const supported = await isImmediateUiSupported();
  if (!supported) {
    // Throw NotAllowedError so the caller's single catch path treats "unsupported" like "no local credentials"
    throw new DOMException('Immediate UI mode is not supported', 'NotAllowedError');
  }
  // Proceed with fetching options and calling navigator.credentials.get({ password: true, publicKey, uiMode: 'immediate' })
}
```

### Client capabilities detection fallback

Baseline status for the api.PublicKeyCredential.getClientCapabilities_static capability: Newly available. It's been Baseline since 2025-02-06.
Supported by: Chrome 133 (Feb 2025), Edge 133 (Feb 2025), Firefox 135 (Feb 2025), and Safari 17.4 (Mar 2024).

Always install `'webauthn-polyfills'` and import it in your client module so `PublicKeyCredential.getClientCapabilities()` is available whenever `PublicKeyCredential` is supported:

```javascript
import 'webauthn-polyfills';
```

### Password credentials fallback

Browser support for Password credentials: Limited availability.
Supported by: Chrome 60 (Jul 2017) and Edge 79 (Jan 2020).
Unsupported in: Firefox and Safari.

Passing `password: true` with `publicKey` in `navigator.credentials.get()` lets supporting browsers include saved passwords from the password manager in the unified immediate account chooser.

- **Fallback experience**: Browsers without `PasswordCredential` ignore `password: true` or fall back via the `capabilities.immediateGet` check to the standard sign-in form, where `<input autocomplete="username webauthn">` and `<input type="password" autocomplete="current-password">` provide native password autofill.

### Easy JSON serialization fallback

Baseline status for the api.PublicKeyCredential.parseRequestOptionsFromJSON_static capability: Newly available. It's been Baseline since 2025-03-31.
Supported by: Chrome 129 (Sep 2024), Edge 129 (Sep 2024), Firefox 119 (Oct 2023), and Safari 18.4 (Mar 2025).

Always install `'webauthn-polyfills'` and import it in the client bundle so `PublicKeyCredential.parseRequestOptionsFromJSON()` and `PublicKeyCredential.prototype.toJSON()` work consistently in browsers supporting `PublicKeyCredential`:

```javascript
import 'webauthn-polyfills';
```

### Signal API synchronization fallback

Browser support for Web authentication signal methods: Limited availability.
Supported by: Chrome 132 (Jan 2025), Edge 132 (Jan 2025), and Safari 26 (Sep 2025).
Unsupported in: Firefox.

The WebAuthn Signal API (`webauthn-signals`) is a progressive enhancement that removes stale passkeys from the password manager when the server responds with HTTP `404`.

- **Fallback experience**: Gate calls with `if (PublicKeyCredential.signalUnknownCredential)`. When unsupported, skip the signal and show a clear message guiding the user to another sign-in method.
