# Forms

## 1. Semantic Structure and Form Element

### Guidelines

- **DO** wrap interactive controls in `<form>` for data collection.
- **DO** wrap search forms and filtering controls in `<search>`.
- **DO** give `<form>` an accessible name via `aria-labelledby` (pointing to form heading) with multiple forms on a page.
- **DO** use `method="POST"` for sensitive data and mutations; `method="GET"` for idempotent requests (e.g., search).
- **DO** specify `action` for destination URL.
- **DO** specify `name` on every control to identify data on submission.
- **DO** use semantic elements: `<button type="submit">`, `<textarea>`, `<select>`, and specific `<input>` types.
- **DO** set `type="button"` on secondary/helper buttons so they do not default to type="submit".
- **DO** use `<fieldset>` and `<legend>` (`<legend>` first) for related controls. **DON'T** use `<fieldset>` for visual styling without `<legend>`
- **DO** use actionable language on submit buttons (e.g., "Save changes").

- **DON'T** nest `<form>` inside `<form>`.
- **DON'T** use `GET` for sensitive data (exposes data in history/logs).
- **DON'T** use generic `<div>`, `<span>`, or `<a>` for form controls.
- **DON'T** use `type="button"` for primary submission buttons.
- **DON'T** disable textarea resizing without alternate layout provisions.
- **DON'T** use CSS to visually reorder form controls away from DOM/keyboard `Tab` order.
- **DON'T** auto-submit when a user changes `<select>`, radios, or checkboxes without explicit submit.

### Code Example

```html
<search>
  <form action="/search" method="GET">
    <label for="q">Search query</label>
    <input type="search" id="q" name="q">
  
    <fieldset>
      <legend>Search filters</legend>
      <input type="checkbox" id="exact" name="exact" value="true">
      <label for="exact">Exact match only</label>
      <input type="checkbox" id="archived" name="archived" value="true">
      <label for="archived">Include archived results</label>
    </fieldset>

    <button type="submit">Search</button>
  </form>
</search>
```

### Selection Control Decision Matrix

| Options Count | Choice Type | Recommended Element | Usability & Accessibility Logic |
| :--- | :--- | :--- | :--- |
| **1** | Binary toggle (Yes/No) | `<input type="checkbox">` | **Reversible State**: Can be checked and unchecked with space unlike a radio button, which gets stuck once checked. |
| **2–5** | Single (Exclusive) | `<input type="radio">` | **Zero-click scanning**: All choices are immediately visible. Faster scan time. |
| **6+** | Single (Exclusive) | `<select>` | **Space conservation**: Use only when vertical space is premium or the list is long. |
| **10+ / Dynamic** | Single (Exclusive) | `<input list="id">` (`<datalist>`) | **Fuzzy Search**: Prevents scrolling fatigue in massive sets (e.g., countries). |
| **2+** | Multi-select | `<input type="checkbox">` | **Standard semantics**: Native non-exclusive toggles. |

**Single-Sentence Mental Model**: "Show 2 to 5 mutually exclusive options as radio buttons; use `<select>` only when space is constrained or the list is long."

## 2. Accessible Labeling and State

### Guidelines

- **DO** associate `<label>` with input using `for` and `id`.
- **DO** place `<label>` before text inputs, `<textarea>`, and `<select>` in DOM and stack it above control for faster scanning.
- **DO** place `<label>` inline after `<input type="checkbox">` and `<input type="radio">` for alignment.
- **DO** use visible labels and keep format instructions (e.g., `3-12 characters`) in label or persistent helper text, not `placeholder` alone.
- **DO** keep label-input margin smaller than form-group margin (**Gestalt Proximity Rule**).
- **DO** set `aria-invalid="true"` on controls failing custom validation; clear it once resolved.
- **DO** use `aria-describedby` to link inputs with help text or error messages.
- **DO** define `lang` on `<html>` for proper device translation.
- **DO** use non-color visual cues (icons, text) for state (do not rely on color alone).
- **DO** indicate required fields visually in label and programmatically with `required`.
- **DO** use `aria-live` for dynamic error announcements.

- **DON'T** use `aria-label` when visible `<label>` works, or override visible text with mismatched `aria-label`.

### Code Example

```html
<div class="field">
  <label for="username">Username: <span aria-hidden="true">*</span></label>
  <input type="text" id="username" name="username" aria-describedby="user-help" required>
  <span id="user-help" class="hint">3-12 characters.</span>
</div>

<style>
  .field {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.25rem;
  margin-block-end: 1.5rem;
  }

  input:focus-visible {
    outline: 3px solid #0b57d0;
    outline-offset: 2px;
  }
</style>
```

## 3. Autofill and Input Hints

### Guidelines

- **DO** use `autocomplete` to specify expected data (e.g., `email`, `tel`, `current-password`, `new-password`).
- **DO** use `inputmode` to optimize on-screen keyboards (e.g., `inputmode="numeric"` for PINs).
- **DO** use `enterkeyhint` to set Enter key label (e.g., `next`, `done`).
- **DO** turn off text correction on identifier fields: `autocorrect="off"` (plus `autocapitalize="none"` and `spellcheck="false"`) on usernames, emails, URLs, codes, and search + inputs. Leave defaults on free-text fields like messages and comments.
- **DO** use single-field inputs for complex numbers (credit cards, phones) to help autofill.
- **DO** use one `<input type="text" inputmode="numeric" autocomplete="one-time-code">` and WebOTP API for SMS passcode verification. See `sms-otp-form` (via `npx -y modern-web-guidance@latest retrieve "sms-otp-form"`).

- **DON'T** use `type="number"` for credit cards, ZIP codes, or one-time passcodes (causes UI scroll issues, removes leading zeros).
- **DON'T** split a value (e.g. 6-digit OTP, phone, credit card) across multiple `<input>` boxes that auto-advance focus. Use `type="text"` with `inputmode="numeric"` (`type=number` adds spinners). Styling can convey a similar UI; JS can set `--value-length` for higher-fidelity styling without usability and accessibility issues.
- **DON'T** block copy-and-paste (`paste` events) or disable `autocomplete` on passwords, verification codes, or other authentication fields.

### Code Example

```html
<label for="zip">ZIP Code:</label>
<input type="text" id="zip" name="zip" autocomplete="postal-code" inputmode="numeric" pattern="\d{5}" enterkeyhint="next">

<label for="username">Username:</label>
<input type="text" id="username" name="username" autocomplete="username" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="done">
```

## 4. Constraints and Validation

### Guidelines

- **DO** use native constraints: `required`, `minlength`, `maxlength`, `pattern`.
- **DO** use CSS pseudo-class `:user-invalid` for non-intrusive styling.
- **DO** use ValidityState API (`setCustomValidity`) for custom messages and clear errors explaining the fix.
- **DO** move focus to first invalid field (or error summary) when submission fails validation.

- **DON'T** use raw `:invalid` alone for error styling; empty required fields must not be marked invalid before interaction.
- **DON'T** disable submit buttons to block validation; let users submit and highlight errors. However, **DO** disable button *after* valid submission is clicked to prevent double-posts.
- **DON'T** trigger validation errors or `aria-live` announcements on every keystroke (validate on submit or `blur`; clear errors on `input`).

### Code Example

```html
<label for="code">Activation Code (4 digits):</label>
<input type="text" id="code" name="code" required pattern="\d{4}">

<script>
  const input = document.getElementById('code');
  input.addEventListener('invalid', () => {
    input.setCustomValidity('Please enter exactly 4 digits.');
  });
  input.addEventListener('input', () => {
    input.setCustomValidity('');
  });
</script>
```

### Validation Event Timing Matrix

| Event Trigger | Phase | Action Allowed | UX / Accessibility Logic |
| :--- | :--- | :--- | :--- |
| **`input`** | Active Typing | **Clear** existing errors only. | **Non-intrusive**: Do not yell at the user before they finish typing. |
| **`blur` / `focusout`** | Exiting Field | **Run** check (if edited) and show error. | **Contextual validation**: Validate once the user indicates they are "done" with a field. |
| **`submit`** | Final Attempt | **Block** and route focus. | **Final gatekeeper**: Intercepts bad payloads and moves keyboard and screen reader focus to the first invalid field or an error summary. |

**Single-Sentence Mental Model**: "Validate on `blur` (if edited) to avoid premature warnings, reset errors on `input` once fixed, and route focus to the first error or summary on `submit`."

**Security vs UX Scale**: Client-side validation serves User Experience; server-side validation serves Security. Never treat browser constraints as a data integrity defense.

## 5. Responsive Design and Typography

### Guidelines

- **DO** use single-column layouts for scanning.
- **DO** set `font: inherit` and `font-size: max(1rem, 1em)` on controls to scale with containers while staying at least `1rem`(16px) to prevent iOS zoom.
- **DO** expand clickable areas for mobile tap targets using padding tricks.
- **DO** ensure tap targets are at least `48px`.
- **DO** use root-relative units (`rem`) and unitless `line-height`.
- **DO** use CSS logical properties (e.g., `margin-inline-start`) for RTL support.

### Code Example

```css
.form-group {
  margin-block-end: 1.5rem;
}

/* Expand clickable tap area without layout shift */
label {
  display: inline-block;
  padding: 10px 0;
  margin: -10px 0;
}

input {
  font: inherit;
  font-size: max(1rem, 1em);
  padding: 0.75rem;
  min-height: 48px;
  box-sizing: border-box;
}

@media (pointer: coarse) {
  input {
    min-height: 52px;
  }
}
```

## 6. Styling Form Controls

### Guidelines

- **DO** use `accent-color` for quick branding of native radios/checkboxes.
- **DO** use `appearance: none` for custom dropdown arrows without breaking semantics.
- **DO** ensure inputs are clearly visible with adequate border contrast (e.g., `#767676` or darker on white backgrounds).
- **DO** maintain visible `:focus-visible` indicator on all controls. Never disable focus outlines (`outline:none`) without high-contrast alternative.
- **DO** hide inputs visually with `.visually-hidden` (`clip-path: inset(50%)`, 1px dimensions), NOT `display: none`, which removes them from the accessibility tree.

### Code Example

```html
<div class="checkbox-container">
  <input type="checkbox" id="sub" name="sub" class="visually-hidden">
  <label for="sub" class="checkbox-label">Subscribe</label>
</div>

<style>
  .visually-hidden {
    position: absolute;
    clip-path: inset(50%);
    overflow: hidden;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    border: 0;
    white-space: nowrap;
  }
  .checkbox-label::before {
    content: "";
    display: inline-block;
    width: 1.25rem;
    height: 1.25rem;
    border: 2px solid #767676;
  }
  input:focus-visible + .checkbox-label::before {
    outline: 2px solid #0b57d0;
  }
</style>
```

## 7. JavaScript and AJAX

### Guidelines

- **DO** check `KeyboardEvent.isComposing` before treating `Enter` as submit in chat or text inputs so IME composition is not interrupted. See `ime-safe-enter-submit` (via `npx -y modern-web-guidance@latest retrieve "ime-safe-enter-submit"`).
- **DO** prevent default navigation on form submit for AJAX (`e.preventDefault()`).
- **DO** use `ValidityState` interfaces for real-time validation checks.
- **DO** announce AJAX submission results via `role="status"` or `aria-live`.
- **DO** use `aria-expanded` and `aria-controls` for dynamic UI reveals.

- **DON'T** block page submission if JS fails; ensure server-side fallback.

### Code Example

```js
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const data = new FormData(form);
  // fetch('/submit', { method: 'POST', body: data });
});
```

## 8. Identity, Payments, and Advanced Security

### Guidelines

- **DO** use `autocomplete="new-password"` for sign-up and `autocomplete="current-password"` for sign-in.
- **DO** allow pasting into password fields.
- **DO** provide a toggle `<button type="button">` with `aria-pressed` so users can unmask password input.
- **DO** indicate exact amounts on pay buttons (e.g., "Pay $100").
- **DO** use `autocomplete="cc-number"`, `cc-exp`, `cc-csc`.
- **DO** use HTTPS for all pages.
- **DO** implement cryptographically secure anti-CSRF tokens for mutating actions (POST/PUT/DELETE).
- **DO** sanitize user input (e.g., via DOMPurify) before injecting into DOM to prevent XSS.
- **DO** protect open forms from spam with accessible CAPTCHAs (e.g., invisible reCAPTCHA) or honeypot fields hidden from assistive tech (`tabindex="-1"`, `aria-hidden="true"`).

- **DON'T** use HTTP `GET` for endpoints executing state changes.
- **DON'T** use inline JavaScript (e.g., `onclick="..."`) in form markup for strict Content Security Policies (CSP).

### Code Example

```html
<form method="post">
  <input type="hidden" name="csrf_token" value="secure_token_abc123">

  <h1>Sign up</h1>

  <div class="form-group">        
    <label for="name">Full name</label>
    <input id="name" name="name" autocomplete="name" required pattern="[\p{L}\.\- ]+">
  </div>

  <div class="form-group">        
    <label for="email">Email</label>
    <input id="email" name="email" type="email" autocomplete="username" required>
  </div>

  <div class="form-group">
    <label for="password">Password</label>
    <button id="toggle-password" type="button" aria-pressed="false" aria-label="Show password" aria-describedby="toggle-warning">
      <img class="icon-eye" src="/icons/eye.svg" alt="" width="20" height="20">
      <img class="icon-eye-off" src="/icons/eye-off.svg" alt="" width="20" height="20">
    </button>
    <span id="toggle-warning" class="visually-hidden">Warning: this will display your password on the screen.</span>
    <input id="password" name="password" type="password" autocomplete="new-password" minlength="8" aria-describedby="password-constraints" required>
    <div id="password-constraints">Eight or more characters.</div>
  </div>

  <button id="sign-up" type="submit">Sign up</button>
</form>
```


## 9. Address Collection

### Guidelines

- **DO** use single field for names.
- **DO** use `autocomplete="street-address"`.
- With users in different countries, **DO** use `<textarea>` for addresses to fit regional formats. If using separate inputs (e.g. Street, City), **DO** use `autocomplete` values `address-line1`, `address-line2`, etc.
- **DO** make postal codes optional.
- **DO** provide "Same as shipping address" checkbox when collecting shipping and billing addresses (scope `autocomplete` with `shipping` or `billing` inside `<fieldset>`).

- **DON'T** split name inputs into rigid variables ("First", "Last") for global audiences.
- **DON'T** enforce Latin-only characters for names and usernames.

### Code Example

```html
<!-- Accessible Address Form with Autofill -->
<form action="/save-address" method="POST">
  <div class="form-group">
    <label for="full-name">Full name</label>
    <input type="text" id="full-name" name="full_name" maxlength="100" required autocomplete="name">
  </div>

  <div class="form-group">
    <label for="address">Address</label>
    <textarea id="address" name="address" required autocomplete="street-address" maxlength="300"></textarea>
  </div>

  <button type="submit">Save Address</button>
</form>
```


## 10. Usability Testing and Analytics

### Guidelines

- **DO** test forms across multiple devices, browsers, and screen sizes.
- **DO** test keyboard-only navigation (`Tab`, `Shift+Tab`, `Space`, `Enter`, Arrow keys) and verify visual focus.
- **DO** emulate various impairments (visual, motor) using browser tools.
- **DO** use analytics to monitor form completion rates and bounce points.
- **DO** track discrete events (e.g., field focus, click) to find micro-friction points.

- **DON'T** rely solely on automated tools (Lighthouse) for usability; test with real users.
- **DON'T** track sensitive personal data in standard event labels.

### Code Example

```html
<form action="/submit" method="POST" id="track-form">
  <label for="postal-code">ZIP or postal code</label>
  <input type="text" id="postal-code" name="postal-code" autocomplete="postal-code" maxlength="20" required>
  <button type="submit" id="submit-btn">Submit</button>
</form>

<script>
  const trackForm = document.getElementById('track-form');
  const trackBtn = document.getElementById('submit-btn');
  
  trackBtn.addEventListener('click', () => {
    console.log('Analytics Event: Submit clicked');
  });
</script>
```

## 11. Multi-Page Forms

### Guidelines

- **DO** display multi-page form progress with clear labels and accessible indicators (e.g., `aria-current="step"` or `<progress>`).
- **DO** allow backward and forward navigation between pages without losing previously entered data.
- **DO** move focus to the new step heading (`tabindex="-1"`) or first input when changing steps without a page reload.
- **DO** use context-specific `enterkeyhint` values (e.g., `"previous"`, `"next"`) to guide navigation via on-screen keyboards.
- **DO** design layouts so the mobile keyboard does not obscure inputs or buttons (e.g., keep them in the upper half when focused or use CSS scroll-padding).

- **DON'T** leave inactive wizard steps in keyboard `Tab` order or accessibility tree (use `hidden`, `display: none`, or `inert` on non-active steps).

### Code Example

```html
<nav aria-label="Progress">
  <ol class="progress-tracker">
    <li class="step-done">Step 1: Account (completed)</li>
    <li class="step-active" aria-current="step">Step 2: Shipping</li>
    <li class="step-todo">Step 3: Payment</li>
  </ol>
</nav>

<button type="button" onclick="history.back()" enterkeyhint="previous">Previous</button>
<button type="submit" enterkeyhint="next">Next</button>
```
