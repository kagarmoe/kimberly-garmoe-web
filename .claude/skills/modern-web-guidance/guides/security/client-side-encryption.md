# Encrypt data client-side with WebCrypto
Use Web Cryptography API (`crypto.subtle`) for client-side/end-to-end encryption (E2EE): Establish shared secrets over untrusted networks with quantum-resistant Key Encapsulation Mechanisms (KEMs)/classical agreement, and encrypt with Authenticated Encryption with Associated Data (AEAD). TLS 1.3 handles transport post-quantum key exchange between browsers, CDNs, origins, not WebCrypto. Symmetric encryption (`'AES-GCM'`, `'ChaCha20-Poly1305'`, `'SHA-256'`), including password-based symmetric ciphers, is quantum-resistant; no KEM needed. For signing/verifying messages/artifacts without encryption, see `digital-signatures` (via `npx -y modern-web-guidance@latest retrieve "digital-signatures"`). Envelope encryption:
- One-time recipient setup (Steps 1–2): Recipient generates key pair, persists `CryptoKeyPair` in IndexedDB for later sessions, exports public key (`'raw-public'`) with suite and key ID for senders.
- Per-message encryption (Steps 3–4): Per payload, sender imports recipient public key, calls `encapsulateKey()` for fresh one-time shared key and ciphertext capsule, encrypts with fresh 12-byte IV and authenticated envelope metadata, sends `{ protectedHeaderBytes, capsuleBytes, iv, ciphertext }`.
## 1. Choose a KEM algorithm and generate a recipient key pair
Unlike Diffie-Hellman key agreement (`deriveKey()`), where both parties combine keys, Key Encapsulation Mechanism (KEM) uses recipient public key to generate random shared secret and ciphertext capsule in one `encapsulateKey()` call; recipient recovers same key with `decapsulateKey()`. Use `'MLKEM768-X25519'` by default: combines post-quantum ML-KEM (NIST FIPS 203) with classical `'X25519'`, so shared secret stays secure if either holds. Use standalone `'ML-KEM-768'` for pure FIPS 203 policy without hybrid component, `'ML-KEM-1024'` with 256-bit `'AES-GCM'` and `'SHA-384'`/`'SHA-512'` for CNSA 2.0 policy. (CNSA 2.0 needs larger symmetric/hash parameters as uniform profile; 128-bit keys and `'SHA-256'` remain quantum-resistant.)
| Algorithm name | Security level & use case | Public key (`'raw-public'`) | Private seed (`'raw-seed'`) | Ciphertext size |
|---|---|---|---|---|
| `'MLKEM768-X25519'` | Hybrid post-quantum (`'ML-KEM-768'`) + classical (`'X25519'`); recommended default | 1216 bytes | 32 bytes | 1120 bytes |
| `'ML-KEM-768'` | NIST Category 3 (~192-bit security); standalone post-quantum KEM | 1184 bytes | 64 bytes | 1088 bytes |
| `'ML-KEM-1024'` | NIST Category 5 (~256-bit security); highest security margin | 1568 bytes | 64 bytes | 1568 bytes |
- Pass `'MLKEM768-X25519'`, `'ML-KEM-768'`, `'ML-KEM-1024'` as algorithm name. Aliases like `'X-Wing'`/`'X25519MLKEM768'` and `'ML-KEM-512'` throw `NotSupportedError`.
- Pass `extractable: false` and `['encapsulateKey', 'decapsulateKey']` (or `['encapsulateBits', 'decapsulateBits']`) for KEM key pair. Non-extractable `CryptoKey`/`CryptoKeyPair` persist across sessions in IndexedDB via structured cloning (`objectStore.put(recipientKeyPair, 'recipient-kem-key')`) without exporting private bytes:
```javascript
const recipientKeyPair = await crypto.subtle.generateKey(
  'MLKEM768-X25519',
  false,
  ['encapsulateKey', 'decapsulateKey'],
);
```
## 2. Export and import keys
Modern WebCrypto algorithms (`'MLKEM768-X25519'`, `'ML-KEM-768'`, `'ML-KEM-1024'`, `'ChaCha20-Poly1305'`) reject legacy `'raw'` format in `importKey()`/`exportKey()` with `NotSupportedError`. Always use explicit key format:
- `'raw-public'`: Public key bytes (`1216`, `1184`, `1568` bytes). Pass `['encapsulateKey']` (or `['encapsulateBits']`) to import KEM public key.
- `'raw-seed'`: Private seed bytes (`32` for `'MLKEM768-X25519'`; `64` for `'ML-KEM-768'`/`'ML-KEM-1024'`). Pass `['decapsulateKey']` (or `['decapsulateBits']`) to import KEM private key; `['encapsulateKey', 'decapsulateKey']` in `importKey()`/`getPublicKey()` throws `SyntaxError`. `'raw'`/`'raw-private'` throw `NotSupportedError` on KEM private keys. `'MLKEM768-X25519'` supports only `'raw-public'`, `'raw-seed'`, `'jwk'`, not `'spki'`/`'pkcs8'`.
- `'raw-secret'`: Symmetric secret key bytes (`'ChaCha20-Poly1305'`; accepted on `'AES-GCM'` and `'HKDF'`). Export recipient public key with `'raw-public'` to serialize bytes (e.g. Base64 via `new Uint8Array(recipientPublicKeyBytes).toBase64()`/hex) and share with senders:
```javascript
// Export the recipient's public key bytes
const recipientPublicKeyBytes = await crypto.subtle.exportKey(
  'raw-public',
  recipientKeyPair.publicKey,
);

// Import the recipient's public key on the sender (usage must be ['encapsulateKey'])
const importedPublicKey = await crypto.subtle.importKey(
  'raw-public',
  recipientPublicKeyBytes,
  'MLKEM768-X25519',
  true,
  ['encapsulateKey'],
);
```
If holding only private `CryptoKey` (even `extractable: false`) and needing its public `CryptoKey`, call `crypto.subtle.getPublicKey()`:
```javascript
const publicKey = await crypto.subtle.getPublicKey(
  recipientKeyPair.privateKey,
  ['encapsulateKey'],
);
```
## 3. Encapsulate and decapsulate a shared key
`encapsulateKey()`/`decapsulateKey()` import 32-byte (256-bit) KEM shared secret into `CryptoKey` using `sharedKeyAlgorithm` (`'raw-secret'` format). Pass `'ChaCha20-Poly1305'`/`'AES-GCM'` directly for AEAD encryption key:
```javascript
// Sender encapsulates a 256-bit AEAD key and produces a ciphertext capsule
const { sharedKey: senderKey, ciphertext: encapsulatedCiphertext } =
  await crypto.subtle.encapsulateKey(
    'MLKEM768-X25519',
    importedPublicKey,
    'ChaCha20-Poly1305', // Or 'AES-GCM'
    false,
    ['encrypt', 'decrypt'],
  );

// Recipient decapsulates the ciphertext capsule to recover the identical AEAD key
const recipientKey = await crypto.subtle.decapsulateKey(
  'MLKEM768-X25519',
  recipientKeyPair.privateKey,
  encapsulatedCiphertext,
  'ChaCha20-Poly1305',
  false,
  ['encrypt', 'decrypt'],
);
```
### Domain separation with `'HKDF'`
To bind shared key to protocol context (`info`, `salt`)/derive many subkeys from one encapsulation, pass `'HKDF'` as `sharedKeyAlgorithm` with `['deriveKey']` usage, then call `crypto.subtle.deriveKey()`:
```javascript
const { sharedKey: hkdfBaseKey, ciphertext } = await crypto.subtle.encapsulateKey(
  'MLKEM768-X25519',
  importedPublicKey,
  'HKDF',
  false,
  ['deriveKey'],
);

const aeadKey = await crypto.subtle.deriveKey(
  {
    name: 'HKDF',
    hash: 'SHA-384', // Matches CNSA 2.0 and P-384 fallback; existing SHA-256 apps remain PQ-safe
    salt: new Uint8Array(0), // Empty salt expands to HashLen zeros per RFC 5869 §2.2
    info: new TextEncoder().encode('envelope-v1'),
  },
  hkdfBaseKey,
  { name: 'AES-GCM', length: 256 }, // Or 'ChaCha20-Poly1305'
  false,
  ['encrypt', 'decrypt'],
);
```
## 4. Encrypt and decrypt payloads (`'ChaCha20-Poly1305'` and `'AES-GCM'`)
Encrypt payloads with AEAD algorithm (`'ChaCha20-Poly1305'`/`'AES-GCM'`) using fresh, cryptographically random 12-byte (96-bit) initialization vector (`iv`) per encryption. Never reuse `(iv, key)` pair. Use `'ChaCha20-Poly1305'` for constant-time performance without AES hardware acceleration, `'AES-GCM'` for existing WebCrypto, FIPS 140, CNSA 2.0 interoperability.
- `'ChaCha20-Poly1305'`: Fixed 256-bit (32-byte) key; `generateKey('ChaCha20-Poly1305', extractable, ['encrypt', 'decrypt'])` takes string/`{ name: 'ChaCha20-Poly1305' }` with no `length` property. `iv` must be exactly 12 bytes; 128-bit Poly1305 tag appends to ciphertext.
- `'AES-GCM'`: Pass `{ name: 'AES-GCM', length: 256 }` to `generateKey()`/`deriveKey()`, and 12-byte `iv` to `encrypt()`/`decrypt()`.
- `additionalData` (AAD): Bind unencrypted metadata (serialized protected `{ version, suite, keyId }` header, capsule bytes, caller metadata like record ID/recipient ID) to auth tag via `additionalData`. Tampering with ciphertext, capsule, metadata makes `decrypt()` reject with `OperationError`.
```javascript
/**
 * Encrypts UTF-8 text with an AEAD CryptoKey ('ChaCha20-Poly1305' or 'AES-GCM').
 * @param {CryptoKey} key
 * @param {string} plaintext
 * @param {Uint8Array} [additionalData]
 */
export async function encryptMessage(key, plaintext, additionalData = new Uint8Array(0)) {
  // Always generate a fresh 12-byte (96-bit) IV per message
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plaintext);

  const ciphertextBuffer = await crypto.subtle.encrypt(
    {
      name: key.algorithm.name,
      iv,
      additionalData,
    },
    key,
    encoded,
  );

  return { iv, ciphertext: new Uint8Array(ciphertextBuffer) };
}

/**
 * Decrypts and authenticates an AEAD payload. Throws OperationError if tampered.
 * @param {CryptoKey} key
 * @param {Uint8Array} iv
 * @param {Uint8Array} ciphertext
 * @param {Uint8Array} [additionalData]
 */
export async function decryptMessage(key, iv, ciphertext, additionalData = new Uint8Array(0)) {
  const plaintextBuffer = await crypto.subtle.decrypt(
    {
      name: key.algorithm.name,
      iv,
      additionalData,
    },
    key,
    ciphertext,
  );

  return new TextDecoder().decode(plaintextBuffer);
}
```
### Authenticate envelope headers and pin suites
Never infer KEM algorithm from public-key byte length; never trust unpinned wire `suite` field:
- Transmit raw header bytes: Serialize `{ version, suite, keyId }` as UTF-8 `protectedHeaderBytes` and send exact bytes with envelope, so peers avoid cross-language JSON re-serialization mismatch.
- Validate against pinned allowlist: Parse `protectedHeaderBytes` and check `version`, `suite`, `keyId` against explicit allowlist and recipient pinned key record before decapsulating:
  ```javascript
  // Allowlisted suites; add policy-specific suites (e.g. ML-KEM-1024 + AES-GCM for CNSA 2.0) here.
  export const ENVELOPE_SUITES = new Map([
    ['mlkem768-x25519-hkdf-sha384-chacha20poly1305', { kem: 'MLKEM768-X25519', aead: 'ChaCha20-Poly1305', fmt: 'raw-public' }],
  ]);

  export function parseAndVerifyHeader(protectedHeaderBytes, recipientRecord) {
    let header;
    try { header = JSON.parse(new TextDecoder().decode(protectedHeaderBytes)); }
    catch { throw new DOMException('Malformed envelope header', 'OperationError'); }
    if (header?.version !== 1 || header.suite !== recipientRecord.suite || header.keyId !== recipientRecord.keyId) {
      throw new DOMException('Envelope header does not match pinned recipient key', 'OperationError');
    }
    const cfg = ENVELOPE_SUITES.get(recipientRecord.suite);
    if (!cfg) throw new DOMException(`Unsupported suite: ${recipientRecord.suite}`, 'NotSupportedError');
    return { header, cfg };
  }
  ```
- Bind exact wire bytes into AAD and HKDF `info`: Length-prefix exact `protectedHeaderBytes`, `capsuleBytes`, and caller metadata so suite-downgrade/metadata tampering fails authentication:
  ```javascript
  export function encodeEnvelopeAad(protectedHeaderBytes, capsuleBytes, extraAad = new Uint8Array(0)) {
    // 4-byte big-endian length prefixes prevent boundary ambiguity across wire fields.
    const aad = new Uint8Array(8 + protectedHeaderBytes.byteLength + capsuleBytes.byteLength + extraAad.byteLength);
    const view = new DataView(aad.buffer);
    view.setUint32(0, protectedHeaderBytes.byteLength, false);
    aad.set(protectedHeaderBytes, 4);
    const capOffset = 4 + protectedHeaderBytes.byteLength;
    view.setUint32(capOffset, capsuleBytes.byteLength, false);
    aad.set(capsuleBytes, capOffset + 4);
    aad.set(extraAad, capOffset + 4 + capsuleBytes.byteLength);
    return aad;
  }
  ```
## Upgrading existing implementations
To migrate existing client-side encryption to post-quantum KEMs:
- Roll out decrypt-legacy/encrypt-PQ first: Keep decrypting legacy ciphertexts (pinned to each stored key's ID and suite) while new key generation/encryption use `'MLKEM768-X25519'` (or `'ML-KEM-768'`/`'ML-KEM-1024'`). Retire legacy decryption only after re-encrypting stored payloads.
- Account for HNDL ("Harvest Now, Decrypt Later") non-retroactivity: Re-encrypting stored data protects only forward, not legacy ciphertexts already transmitted publicly/recorded. Rotate exposed secrets.
- Do not churn symmetric-only encryption: Existing symmetric encryption (`'AES-GCM'` 128-/256-bit, `'ChaCha20-Poly1305'`, `'SHA-256'`), including password-based symmetric cipher layer, is quantum-resistant. Migration needs compliance profile like CNSA 2.0 mandating 256-bit AES and `'SHA-384'`/`'SHA-512'`.
- Keep encryption and signing keys separate: Generate distinct keys for ML-KEM encapsulation and ML-DSA signing; post-quantum encryption/signing keys cannot convert/reuse across purposes.
- Skip two-hop classical migrations where possible: When migrating off legacy 256-bit curves (`'P-256'`/`'X25519'`), move directly to `'MLKEM768-X25519'`, not via `'P-384'` first. Reserve `'P-384'` only for environments that cannot yet deploy post-quantum KEMs.
## Fallback strategies
Baseline for Web Cryptography: Widely available since 2017-09-19. Support: Chrome 37 (Aug 2014), Edge 12 (Jul 2015), Firefox 34 (Dec 2014), and Safari 11 (Sep 2017). If Baseline target lacks `SubtleCrypto.supports()`, `encapsulateKey()`, `'ChaCha20-Poly1305'`, detect support with static `SubtleCrypto.supports()` and pick fallback for threat model:
- Cross-browser post-quantum/HNDL protection (vetted JS/WASM fallback): Native post-quantum WebCrypto keys/capsules throw `NotSupportedError` without native support; silent fallback to classical encryption drops "Harvest Now, Decrypt Later" (HNDL) protection for long-lived secrets. For cross-browser post-quantum confidentiality, use native WebCrypto as fast path and conditionally load (dynamic `import()`, code-split so supporting runtimes never download it) vetted JavaScript/WebAssembly ML-KEM implementation when `SubtleCrypto.supports()` is unavailable/returns `false`, fail closed not downgrading silently.
- Interim classical WebCrypto stopgap (`'ECDH'` `'P-384'` + `'HKDF'` `'SHA-384'` + 256-bit `'AES-GCM'`): For zero-dependency classical fallback during transition, use ephemeral-static `'ECDH'` on `'P-384'` (prefer `'P-384'` over 256-bit curves like `'P-256'`/`'X25519'`; gives no post-quantum protection). Generate ephemeral `'ECDH'` `'P-384'` sender keys, export 97-byte uncompressed `'raw'` public key as capsule, derive 384 bits via `deriveBits({ name: 'ECDH', public: peerPublicKey }, privateKey, 384)`, pass bits through `'HKDF'` (`'SHA-384'`) to derive 256-bit `'AES-GCM'` key.
- Detect support with `SubtleCrypto.supports()` on `SubtleCrypto` constructor, not `crypto.subtle`: Bare algorithm strings work for `'encapsulateKey'`, `'decapsulateKey'`, `'generateKey'`, `'importKey'`, `'exportKey'`, `'getPublicKey'`; probing `'deriveKey'`, `'encrypt'`, `'decrypt'` needs full parameters. For `'HKDF'`, pass `{ name: 'HKDF', hash: 'SHA-384', salt: new Uint8Array(0), info: new Uint8Array(0) }` (omitting `salt`/`info` silently returns `false`); for `'encrypt'`/`'decrypt'`, pass `iv`, like `{ name: 'ChaCha20-Poly1305', iv: new Uint8Array(12) }`.
- Key format in fallback (`'raw'`): Runtimes with Modern WebCrypto accept `'raw-public'` on `'ECDH'`; use `'raw'` on classical fallback paths for broader compatibility.
```javascript
// Register the interim classical stopgap (non-PQ) alongside the PQ suite from Section 4:
const ECDH_P384 = { name: 'ECDH', namedCurve: 'P-384' };
ENVELOPE_SUITES.set('ecdh-p384-hkdf-sha384-aes256gcm', {
  aead: { name: 'AES-GCM', length: 256 },
  fmt: 'raw',
});

export function supportsPostQuantumEnvelope() {
  // Full HkdfParams (hash, salt, info) are required or supports('deriveKey', ...) returns false.
  const hkdf = { name: 'HKDF', hash: 'SHA-384', salt: new Uint8Array(0), info: new Uint8Array(0) };
  return (
    typeof globalThis.SubtleCrypto?.supports === 'function' &&
    SubtleCrypto.supports('encapsulateKey', 'MLKEM768-X25519', 'HKDF') &&
    SubtleCrypto.supports('deriveKey', hkdf, 'ChaCha20-Poly1305')
  );
}

export async function generateRecipientKeys(keyId = 'recipient-1') {
  const suite = supportsPostQuantumEnvelope()
    ? 'mlkem768-x25519-hkdf-sha384-chacha20poly1305'
    : 'ecdh-p384-hkdf-sha384-aes256gcm';
  const { kem, fmt } = ENVELOPE_SUITES.get(suite);
  const keyPair = await crypto.subtle.generateKey(
    kem ?? ECDH_P384,
    false,
    kem ? ['encapsulateKey', 'decapsulateKey'] : ['deriveBits'],
  );
  const publicKeyBytes = new Uint8Array(await crypto.subtle.exportKey(fmt, keyPair.publicKey));
  return { version: 1, suite, keyId, keyFormat: fmt, keyPair, publicKeyBytes };
}

async function deriveAeadKey(hkdfKey, aead, info) {
  return crypto.subtle.deriveKey(
    { name: 'HKDF', hash: 'SHA-384', salt: new Uint8Array(0), info },
    hkdfKey,
    aead,
    false,
    ['encrypt', 'decrypt'],
  );
}

async function deriveEcdhAeadKey(privateKey, peerPublicKey, aead, info) {
  const bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: peerPublicKey }, privateKey, 384);
  const hkdfKey = await crypto.subtle.importKey('raw', bits, 'HKDF', false, ['deriveKey']);
  return deriveAeadKey(hkdfKey, aead, info);
}

export async function encapsulateEnvelopeKey(recipientPublic, extraAad = new Uint8Array(0)) {
  const cfg = ENVELOPE_SUITES.get(recipientPublic.suite);
  if (!cfg) throw new DOMException(`Unsupported suite: ${recipientPublic.suite}`, 'NotSupportedError');
  const header = { version: recipientPublic.version ?? 1, suite: recipientPublic.suite, keyId: recipientPublic.keyId };
  const protectedHeaderBytes = new TextEncoder().encode(JSON.stringify(header));
  const pubKey = recipientPublic.publicKey ?? await crypto.subtle.importKey(
    cfg.fmt, recipientPublic.publicKeyBytes, cfg.kem ?? ECDH_P384, true, cfg.kem ? ['encapsulateKey'] : [],
  );

  if (cfg.kem) {
    // Route native KEM output through HKDF so both paths bind header + capsule + AAD consistently.
    const { sharedKey: hkdfKey, ciphertext } = await crypto.subtle.encapsulateKey(
      cfg.kem, pubKey, 'HKDF', false, ['deriveKey'],
    );
    const capsuleBytes = new Uint8Array(ciphertext);
    const aadBytes = encodeEnvelopeAad(protectedHeaderBytes, capsuleBytes, extraAad);
    return {
      header,
      protectedHeaderBytes,
      aadBytes,
      sharedKey: await deriveAeadKey(hkdfKey, cfg.aead, aadBytes),
      capsuleBytes,
    };
  }
  // Classical fallback: ephemeral ECDH P-384 key pair; send 97-byte raw public key as capsule
  const eph = await crypto.subtle.generateKey(ECDH_P384, false, ['deriveBits']);
  const capsuleBytes = new Uint8Array(await crypto.subtle.exportKey('raw', eph.publicKey));
  const aadBytes = encodeEnvelopeAad(protectedHeaderBytes, capsuleBytes, extraAad);
  return {
    header,
    protectedHeaderBytes,
    aadBytes,
    sharedKey: await deriveEcdhAeadKey(eph.privateKey, pubKey, cfg.aead, aadBytes),
    capsuleBytes,
  };
}

export async function decapsulateEnvelopeKey(
  recipientRecord,
  protectedHeaderBytes,
  capsuleBytes,
  extraAad = new Uint8Array(0),
) {
  const { cfg } = parseAndVerifyHeader(protectedHeaderBytes, recipientRecord);
  const aadBytes = encodeEnvelopeAad(protectedHeaderBytes, capsuleBytes, extraAad);

  if (cfg.kem) {
    const hkdfKey = await crypto.subtle.decapsulateKey(
      cfg.kem, recipientRecord.keyPair.privateKey, capsuleBytes, 'HKDF', false, ['deriveKey'],
    );
    return { sharedKey: await deriveAeadKey(hkdfKey, cfg.aead, aadBytes), aadBytes };
  }
  const ephPub = await crypto.subtle.importKey('raw', capsuleBytes, ECDH_P384, true, []);
  return {
    sharedKey: await deriveEcdhAeadKey(recipientRecord.keyPair.privateKey, ephPub, cfg.aead, aadBytes),
    aadBytes,
  };
}
```
