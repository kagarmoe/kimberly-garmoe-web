# SMS OTP form verification

SMS one-time passcode (OTP) verification is common for phone verification, account recovery, step-up authentication, and payment confirmation. Switching between browser and SMS app to memorize or paste a code adds friction, drop-off, and phishing risk.

Combine semantic `<form>` markup, `<input autocomplete="one-time-code" inputmode="numeric">`, origin-bound SMS formatting (`@domain #code`), and WebOTP (`OTPCredential`) for a layered, progressively enhanced flow:

1. **Automatic extraction and submission**: WebOTP browsers verify the origin against the `@domain #code` SMS line, populate `<input>`, and trigger verification with one tap.
2. **Origin-bound keyboard autofill**: Browsers/OSes supporting `autocomplete="one-time-code"` (e.g. Safari on iOS, iPadOS, macOS) parse the `@domain #code` message and suggest the code in the keyboard autofill bar only when the domain matches.
3. **Frictionless manual entry**: Users entering a code from another device get a numeric virtual keypad via `inputmode="numeric"` without `<input type="number">` hazards.

## Security considerations

SMS OTP verifies phone possession and gives convenient step-up verification, but SMS transport and numbers are subject to SIM swapping, number recycling, and interception. Always pair client-side autofill and WebOTP with origin-bound `@domain #code` SMS formatting so browser and OS verify the target domain before suggesting or delivering a code. For primary phishing-resistant authentication, prefer passkeys over SMS codes (see `passkeys` via `npx -y modern-web-guidance@latest retrieve "passkeys"`).

## Semantic form markup

Wrap the verification control in a semantic `<form>` with `method="POST"` and an explicit `<button type="submit">`. Use one `<input>`, not separate boxes for digits.

- **Use `type="text"` with `inputmode="numeric"`**: Never use `type="number"` for OTP codes: a one-time passcode is an identifier string that may contain leading zeros (e.g. `012345`), not a quantity. `type="number"` adds spinners, can strip leading zeros, and allows accidental scroll-wheel changes. Avoid `type="tel"`, a legacy workaround for full phone numbers. Pair `type="text"` with `inputmode="numeric"` for a digits-only mobile keypad.
- **Add `autocomplete="one-time-code"`**: Tells browsers and OSes to suggest incoming SMS codes in the autofill bar when `<input>` is focused.
- **Place instructional hints above the `<input>`**: Associate a visible `<label>` with `for` and `id`, and put format instructions (`aria-describedby`) visually **above** `<input>` so autofill popovers and mobile keyboards do not cover them.
- **Do not split digits across multiple `<input>` elements**: Multi-box patterns (six `maxlength="1"` inputs) break native `autocomplete="one-time-code"` autofill in many browsers, hinder copy-paste, and complicate screen reader navigation. For a segmented look, style one `<input>` with `letter-spacing` and a monospace font.

```html
<form id="otp-form" action="/verify-otp" method="POST">
  <div class="form-group">
    <label for="otp-input">Verification code</label>
    <!-- Place the hint above the input so autofill popovers and mobile keyboards do not obscure it -->
    <p id="otp-format-hint" class="field-hint">
      Enter the 6-digit code sent to your phone.
    </p>
    <!-- MANDATORY: Use a single input with type="text", inputmode="numeric", and autocomplete="one-time-code" -->
    <input
      type="text"
      id="otp-input"
      name="otp"
      inputmode="numeric"
      autocomplete="one-time-code"
      pattern="\d{6}"
      maxlength="6"
      aria-describedby="otp-format-hint"
      required>
  </div>
  <button type="submit">Verify code</button>
</form>
```

```css
/* Optional: Style a single input to visually space digits without splitting the DOM element */
#otp-input {
  font-family: ui-monospace, monospace;
  font-size: 1.25rem; /* Example value: must be at least 1rem (16px) to prevent mobile browser auto-zoom */
  letter-spacing: 0.35em;
  min-height: 48px;
  padding: 0.5rem 0.75rem;
  box-sizing: border-box;
}
```

## Origin-bound SMS message format

Both WebOTP and Safari's domain-bound `autocomplete="one-time-code"` autofill verify the code belongs to your site. Backend SMS must format the **last line** with the origin domain prefixed `@` and the OTP prefixed `#`:

```text
Your verification code is 123456.

@example.com #123456
```

Enforce these formatting rules on the outgoing SMS:

- **Include human-readable text first**: Start the SMS with a clear sentence containing the code so users typing manually on another device can read it.
- **Place `@<domain> #<otp>` on the very last line**: The `@` character must start the final line, with no trailing lines or signature text.
- **Use only the host domain**: Exclude URL scheme (`https://` or `http://`), port (`:8080`), or path (`/verify`) from `@domain`.
- **Separate tokens with a single space**: Put exactly one space between `@<domain>` and `#<otp>`. Never include whitespace inside the domain or between `#` and the code.

## Integrating the WebOTP API into your verification flow

WebOTP (`OTPCredential`) requires a Secure Context (`https://` in production, `http://localhost` locally). Instead of a disconnected `DOMContentLoaded` script calling `form.submit()`, integrate `navigator.credentials.get()` into your verification UI lifecycle and submission handler:

- **Tie the request lifecycle to the active OTP step**: Start listening when the verification input is rendered and active, e.g. when the OTP step mounts after an SMS request or the user clicks "Resend code".
- **Manage an `AbortController` across all exit paths**: Pass an `AbortSignal` (`signal: ac.signal`) to `navigator.credentials.get()`. Call `ac.abort()` when:
    - The user manually submits the form (or submits a code filled via `autocomplete="one-time-code"`).
    - A new SMS code is requested ("Resend code"); abort the previous controller before creating a new one.
    - The verification component, dialog, or route unmounts.
- **Trigger the application's submission handler (`form.requestSubmit()`)**: When `navigator.credentials.get()` resolves with `otp`, set `otpInput.value = otp.code` and call `form.requestSubmit()` (or your verification function directly). Do **NOT** call `form.submit()`: it bypasses `submit` listeners (`event.preventDefault()`/`fetch()` handlers) and native validation.

```javascript
const otpForm = document.getElementById('otp-form');
const otpInput = document.getElementById('otp-input');

let otpAbortController = null;

function stopSmsOtpListener() {
  if (otpAbortController) {
    otpAbortController.abort();
    otpAbortController = null;
  }
}

async function startSmsOtpListener() {
  // Feature-detect WebOTP support
  if (!otpInput || !('OTPCredential' in window)) {
    return;
  }

  // Cancel any previous pending WebOTP request (e.g., when re-sending an SMS code)
  stopSmsOtpListener();
  const ac = new AbortController();
  otpAbortController = ac;

  try {
    const otp = await navigator.credentials.get({
      otp: { transport: ['sms'] },
      signal: ac.signal,
    });

    if (!otp) return;
    otpInput.value = otp.code;

    // Trigger standard form submission so submit event listeners and validation run
    if (otpForm) {
      otpForm.requestSubmit();
    }
  } catch (err) {
    // Expected when aborted by manual submission, resend, unmount, or user dismissal
    if (err && err.name === 'AbortError') {
      return;
    }
    console.error('WebOTP verification error:', err);
  }
}

otpForm.addEventListener('submit', async (event) => {
  // MANDATORY: Abort any in-flight WebOTP request when the form is submitted
  stopSmsOtpListener();

  // Application-specific submission logic (e.g., AJAX fetch or native POST)
  event.preventDefault();
  const formData = new FormData(otpForm);
  // await fetch(otpForm.action, { method: 'POST', body: formData });
});

// Start listening when the OTP verification step becomes active
startSmsOtpListener();
```

## Cross-origin iframe verification

SMS OTP inside a cross-origin `<iframe>` is restricted by default, mainly for embedded payment confirmation (e.g. 3D Secure where `shop.example` embeds an issuer challenge from `bank.example`). WebOTP there needs three coordinated configurations:

1. **Bind both origins on the last line**: Put the top-level embedding domain first (`@shop.example`), then `#<otp>`, then a space and the embedded iframe domain (`@bank.example`):

```text
Your verification code is 123456.

@shop.example #123456 @bank.example
```

2. **Send the `Permissions-Policy` HTTP response header**: Delegate `otp-credentials` to the cross-origin iframe origin in the parent document HTTP headers:

```http
Permissions-Policy: otp-credentials=(self "https://bank.example")
```

3. **Add `allow="otp-credentials"` to the `<iframe>` element**: Grant the permission policy on the embedding page `<iframe>` tag, with a descriptive `title` for screen readers:

```html
<iframe
  src="https://bank.example/verify"
  allow="otp-credentials"
  title="Payment verification">
</iframe>
```

In the `<iframe>` document served by `https://bank.example`, use the same `<form>` markup and `navigator.credentials.get({ otp: { transport: ['sms'] }, signal: ac.signal })` verification lifecycle shown above.

## Fallback strategies

### WebOTP API fallback

Browser support for WebOTP: Limited availability.
Supported by: Chrome 93 (Aug 2021), Edge 93 (Sep 2021), and Safari 27 (Sep 2026).
Unsupported in: Firefox.

If target browsers lack WebOTP (`OTPCredential`), do not load a third-party polyfill: reading incoming SMS needs OS-level integration. Instead rely on the three-tier progressive enhancement in `<input>` markup:

- **Progressive enhancement experience**: Guard `navigator.credentials.get({ otp: { transport: ['sms'] } })` with `if ('OTPCredential' in window)`. Without `OTPCredential`:
    1. Browsers supporting `autocomplete="one-time-code"` (e.g. Safari on iOS 14+, iPadOS, macOS with iCloud SMS relay) parse the `@domain #code` SMS and show the code in the system keyboard autofill bar when `<input>` is focused.
    2. Other browsers fall back to manual entry in the single `<input type="text" inputmode="numeric" pattern="\d{6}" maxlength="6" required>`, showing a numeric mobile keypad and submitting via `<button type="submit">`.

### Permissions Policy fallback

Browser support for Permissions policy: Limited availability.
Supported by: Chrome 108 (Nov 2022) and Edge 108 (Dec 2022).
Unsupported in: Firefox and Safari.

If the browser cannot delegate `otp-credentials` via `Permissions-Policy` and `<iframe allow="otp-credentials">`, the embedded verification `<form>` degrades to `autocomplete="one-time-code"` keyboard suggestions and manual numeric input, without unhandled exceptions.

### Inputmode and AbortController support

Baseline status for inputmode: Widely available. It's been Baseline since 2021-12-07.
Supported by: Chrome 66 (Apr 2018), Edge 79 (Jan 2020), Firefox 95 (Dec 2021), Safari 12.1 (Mar 2019), and Safari iOS 12.2 (Mar 2019).

Baseline status for AbortController and AbortSignal: Widely available. It's been Baseline since 2019-03-25.
Supported by: Chrome 66 (Apr 2018), Edge 16 (Oct 2017), Firefox 57 (Nov 2017), Safari 12.1 (Mar 2019), and Safari iOS 12.2 (Mar 2019).

Both HTML `inputmode` and `AbortController` (`AbortSignal`) are supported across modern browsers, with no polyfill or fallback code needed.
