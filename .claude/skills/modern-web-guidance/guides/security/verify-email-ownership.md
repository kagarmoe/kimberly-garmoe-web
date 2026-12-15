# Verify email address ownership

Collecting email address during sign-up, sign-in, checkout, or account recovery traditionally requires out-of-band one-time passcode (OTP) or magic link to verify ownership. Users must leave your page, wait for email, and copy codes, adding friction, drop-off, and phishing risk, and revealing to email provider which relying party (RP) user visits.

**Email Verification API** (client-side HTML extension) and **Email Verification Protocol (EVP)** (backend cryptographic protocol) let relying party verify user control of email address without sending email. Browser intermediates between relying party and user's email provider (issuer):

1. Relying party includes hidden `<input>` with `autocomplete="email-verification-token"` and single-use cryptographic `nonce` in same `<form>` as email input.
2. When user selects or enters email, browser looks up domain's `_email-verification.<domain>` DNS `TXT` record, verifies user has active session with authoritative issuer, and requests **Email Verification Token (EVT)** without disclosing relying party's identity to issuer.
3. Browser binds EVT to relying party's origin and session `nonce` in **Key Binding JWT (KB-JWT)** signed with ephemeral browser key pair (`EVT + KB-JWT`), populates hidden input, and submits form.
4. Relying party's backend verifies cryptographic chain and, if valid, skips email OTP or magic link step.

## 1. Enable the Origin Trial and Render the Verification Form

To participate as verifying site (relying party):

1. **Provide Origin Trial token** on form page with `Origin-Trial` HTTP response header or `<meta http-equiv="origin-trial">` element.
   - **Third-party origin trials:** Embedded identity SDKs can inject third-party trial token if Origin Trial registrant origin matches issuer domain (same-site with issuer, e.g. `https://issuer.example`).
2. **Generate cryptographically random nonce per form render** with at least 128 bits of entropy (e.g. `randomBytes(32).toString('base64url')` from `node:crypto`). Store it in **server-side session state** keyed by `HttpOnly`, `Secure`, `SameSite=Lax` session ID cookie. Never store expected `nonce` directly in client cookie, where attacker could replay both cookie and token. Render it into hidden token input's `nonce` attribute. Serve page with `Cache-Control: no-store` so back/forward navigation does not reuse consumed nonce.
3. **Add hidden token input** (`autocomplete="email-verification-token"`) inside same `<form>` as email input (`autocomplete="email"`).

```html
<!-- Serve with:
     Origin-Trial: <YOUR_ORIGIN_TRIAL_TOKEN>
     Cache-Control: no-store -->
<form method="POST" action="/api/verify-email">
  <label for="email">Email address:</label>
  <input
    type="email"
    id="email"
    name="email"
    autocomplete="email"
    required
  />

  <!-- MANDATORY: Must be in the same <form> as the email input.
       The nonce value must be freshly generated on the server per form render. -->
  <input
    type="hidden"
    name="token"
    nonce="SERVER_GENERATED_PER_FORM_NONCE"
    autocomplete="email-verification-token"
  />

  <button type="submit">Continue</button>
</form>
```

## 2. Verify the Submitted Token on the Server

On form submission, treat `token` as untrusted input. Atomically read and delete expected `nonce` from your server-side session store on receipt. If `token` is empty (e.g. in browsers without EVP support or when user is signed out of their email provider), or if verification fails, fall back immediately to your standard email OTP or magic link flow:

```javascript
// Replace with your public relying-party origin
const RP_ORIGIN = 'https://rp.example.com';

export async function handleSignupSubmission(request) {
  const formData = await request.formData();
  const submittedEmail = String(formData.get('email') || '').trim();
  const rawToken = String(formData.get('token') || '').trim();
  // Atomically read and delete the single-use nonce from server-side session state
  const expectedNonce = await consumeSessionNonce(request);

  if (rawToken && expectedNonce) {
    try {
      await verifyEmailVerificationToken({
        rawToken,
        submittedEmail,
        expectedNonce,
        expectedAudience: RP_ORIGIN,
      });
      // Fast path: email ownership is cryptographically verified; skip OTP email.
      return completeAccountCreation(submittedEmail);
    } catch (err) {
      // Log token verification failures before falling back to standard email verification.
      console.error('Email verification token check failed:', err);
    }
  }

  // Fallback path: send standard OTP code or magic link email to submittedEmail.
  return sendTraditionalVerificationEmail(submittedEmail);
}
```

Use established SD-JWT and JOSE/JWT libraries for your backend platform (e.g. `@sd-jwt/core` and `jose` in Node.js, `sd-jwt-python` / `jwcrypto` in Python, or `sd-jwt-java` / Nimbus JOSE+JWT on JVM) to implement `verifyEmailVerificationToken`. Don't hand-roll custom JWT or SD-JWT parsing code.

### Step 1: Parse the SD-JWT claims and validate the email address

After consuming single-use `expectedNonce` from server-side session storage, decode SD-JWT presentation (`EVT + KB-JWT`). Verify that:
- Both issuer JWT (`jwt`) and Key Binding JWT (`kbJwt`) exist, along with issuer claim (`iss`).
- `evtPayload.email_verified === true`.
- `evtPayload.email` matches submitted form email with **case-insensitive comparison** (`toLowerCase()`).

```javascript
import { createHash } from 'node:crypto';
import { decodeSdJwtSync } from '@sd-jwt/core';

const hasher = (data, alg) =>
  createHash(alg === 'sha-256' ? 'sha256' : alg).update(data).digest();

const decoded = decodeSdJwtSync(rawToken, hasher);
const evtPayload = decoded.jwt.payload;
const iss = evtPayload.iss;

if (!expectedNonce || !decoded.kbJwt || !iss || evtPayload.email_verified !== true) {
  throw new Error('Missing nonce, KB-JWT, issuer, or email_verified !== true.');
}
// MANDATORY: Compare email addresses case-insensitively
if (evtPayload.email?.toLowerCase() !== submittedEmail.toLowerCase()) {
  throw new Error('Submitted email does not match the EVT email claim.');
}
```

### Step 2: Validate DNS TXT delegation and load the issuer JWKS

Before any network request to `iss`, verify submitted email domain delegates authority to exact issuer via `_email-verification.<domain>` DNS `TXT` record (`iss=<issuer-host>` -> `https://<issuer-host>`, with no port, path, or trailing slash). When DNS delegation matches `iss` byte-for-byte, fetch `${iss}/.well-known/email-verification` over HTTPS, confirm `metadata.issuer === iss`, and load issuer's JSON Web Key Set (JWKS).

> **Note on `kid` handling:** Some major providers (e.g. Gmail) omit `kid` from EVT header. When `kid` is absent and JWKS has multiple keys, `jose` throws `ERR_JWKS_MULTIPLE_MATCHING_KEYS` (`AsyncIterable` of matching `CryptoKey`s). Iterate with `for await (const publicKey of err)` to trial-verify each key, as in Step 3.

```javascript
import dns from 'node:dns/promises';
import { createRemoteJWKSet } from 'jose';

const domain = submittedEmail.split('@')[1];
const txtRecords = (await dns.resolveTxt(`_email-verification.${domain}`)).map((r) => r.join(''));
if (!txtRecords.some((txt) => txt.startsWith('iss=') && `https://${txt.slice(4).trim()}` === iss)) {
  throw new Error(`Issuer "${iss}" is not delegated via DNS for "${domain}".`);
}

const discoveryUrl = new URL('/.well-known/email-verification', iss);
if (discoveryUrl.protocol !== 'https:') throw new Error('Issuer must use HTTPS.');
const metadata = await (await fetch(discoveryUrl)).json();
if (metadata.issuer !== iss || !metadata.jwks_uri?.startsWith('https://')) {
  throw new Error('Invalid issuer metadata or non-HTTPS jwks_uri.');
}
const issuerJwks = createRemoteJWKSet(new URL(metadata.jwks_uri));
```

### Step 3: Verify the EVT signature and Key Binding JWT (`KB-JWT`)

Verify both signatures and cryptographic binding between tokens using explicit asymmetric algorithm allowlist (`['Ed25519', 'EdDSA', 'ES256']`):
1. **EVT signature (`verifier`):** Verify against `issuerJwks` (catch `ERR_JWKS_MULTIPLE_MATCHING_KEYS` to iterate candidate keys when `kid` is omitted), enforcing `iss` and tight freshness window (`maxTokenAge: '5m'`, `clockTolerance: '1m'`).
2. **Holder binding (`kbVerifier` and `sdJwt.verify` options):** Extract browser's ephemeral public key from `evtPayload.cnf.jwk`. Confirm `cnf.jwk.alg` and `decoded.kbJwt.header.alg` are in `ALLOWED_ALGS` and match (treating `'Ed25519'` and `'EdDSA'` as equivalent while Origin Trial implementations transition to RFC 9864 `'Ed25519'`). Verify `KB-JWT` signature with `typ: 'kb+jwt'`. Pass `keyBindingNonce: expectedNonce`, `expectedKeyBindingAudience: expectedAudience`, and `keyBindingMaxAgeSeconds: 300` to `sdJwt.verify()`. `@sd-jwt/core` invokes `kbVerifier` and validates `nonce`, `aud`, `iat`, and `sd_hash` only when `keyBindingNonce` is supplied.

```javascript
import { SDJwtInstance } from '@sd-jwt/core';
import { importJWK, jwtVerify } from 'jose';

// IETF draft-hardt-email-verification-02 (§3.3, §5.1.1) specifies RFC 9864 'Ed25519' and 'ES256'.
// TODO: Remove 'EdDSA' once live issuers (e.g. Gmail) and Chrome Origin Trial builds finish
// transitioning from 'EdDSA' (with crv: 'Ed25519') to 'Ed25519'.
const ALLOWED_ALGS = ['Ed25519', 'EdDSA', 'ES256'];
const normalizeAlg = (alg) => (alg === 'Ed25519' ? 'EdDSA' : alg);
const evtOptions = {
  typ: 'ev+sd-jwt',
  issuer: iss,
  algorithms: ALLOWED_ALGS,
  maxTokenAge: '5m',
  clockTolerance: '1m',
};

const sdJwt = new SDJwtInstance({
  hasher,
  verifier: async (data, sig) => {
    const compactEvt = `${data}.${sig}`;
    try {
      await jwtVerify(compactEvt, issuerJwks, evtOptions);
    } catch (err) {
      // When `kid` is omitted (e.g. Gmail) and multiple keys match in the JWKS,
      // jose throws JWKSMultipleMatchingKeys, which yields each matching CryptoKey.
      if (err?.code !== 'ERR_JWKS_MULTIPLE_MATCHING_KEYS') throw err;
      let matched = false;
      for await (const publicKey of err) {
        try {
          await jwtVerify(compactEvt, publicKey, evtOptions);
          matched = true;
          break;
        } catch {}
      }
      if (!matched) throw err;
    }
    return true;
  },
  kbVerifier: async (data, sig) => {
    const holderJwk = evtPayload.cnf?.jwk;
    const holderAlg = holderJwk?.alg;
    const kbAlg = decoded.kbJwt.header.alg;
    if (
      !holderAlg ||
      !kbAlg ||
      !ALLOWED_ALGS.includes(holderAlg) ||
      !ALLOWED_ALGS.includes(kbAlg) ||
      normalizeAlg(kbAlg) !== normalizeAlg(holderAlg)
    ) {
      throw new Error('Missing, disallowed, or mismatched KB-JWT algorithm.');
    }
    const holderKey = await importJWK(holderJwk, kbAlg);
    await jwtVerify(`${data}.${sig}`, holderKey, {
      typ: 'kb+jwt',
      audience: expectedAudience,
      algorithms: [kbAlg],
      maxTokenAge: '5m',
      clockTolerance: '1m',
    });
    return true;
  },
});

const verified = await sdJwt.verify(rawToken, {
  requiredClaimKeys: ['email', 'email_verified'],
  keyBindingNonce: expectedNonce,
  expectedKeyBindingAudience: expectedAudience,
  keyBindingMaxAgeSeconds: 300,
  skewSeconds: 60,
});
```

## Best practices

- **DO** verify all tokens strictly on server. **DO NOT** validate tokens in client-side JavaScript or trust client-side verification state. Client checks can be bypassed or forged and give zero trust guarantee.
- **DO** use established SD-JWT and JOSE/JWT libraries for your backend platform (e.g. `@sd-jwt/core` and `jose` in Node.js) to parse and validate `EVT~KB-JWT`. Pass `keyBindingNonce` to `sdJwt.verify()` so Key Binding verification can't be bypassed. **DO NOT** hand-roll custom JWT, SD-JWT, or `sd_hash` parsing and signature verification.
- **DO** generate fresh cryptographic `nonce` (at least 128 bits, e.g. `randomBytes(32).toString('base64url')`) on server per form render. Store it in **server-side session state**, not directly in client cookie, and serve form page with `Cache-Control: no-store`.
- **DO** atomically read and delete expected `nonce` from server-side session storage when `POST` request arrives, so intercepted token can't be replayed.
- **DO** compare `evtPayload.email` with submitted form email **case-insensitively** (`email.toLowerCase()`), while preserving submitted email string.
- **DO** trial-verify all keys in issuer's JWKS when `kid` is absent from EVT header (providers e.g. Gmail omit `kid`).
- **DO** verify DNS delegation (`_email-verification.<domain>`) before trusting any `iss` claim in EVT, and confirm `metadata.issuer === iss` in `.well-known/email-verification` response.
- **DO NOT** treat email ownership verification as proof of inbox deliverability. EVP proves user controls email account with authoritative provider. Still send transactional welcome emails and handle bounces normally.
- **DO NOT** block account creation or sign-in when `token` is empty or verification fails. Always degrade gracefully to your standard email OTP or magic link flow.

## Fallback strategy

Email Verification (`autocomplete="email-verification-token"`) is **progressive enhancement** over traditional out-of-band verification (OTP codes or magic links):

- **Unsupported browsers:** Browsers without `autocomplete="email-verification-token"` support ignore hidden input and submit form with empty `token`.
- **Unauthenticated or non-participating email domains:** When email domain has no `_email-verification` DNS `TXT` record, or user has no active session with their email provider in browser, browser submits with empty `token`.
- **Expired or invalid tokens:** If `nonce` expired, was already consumed, or fails any step of `verifyEmailVerificationToken` in `handleSignupSubmission`, server catches error and sends traditional OTP or magic link email without interrupting sign-up or sign-in.
