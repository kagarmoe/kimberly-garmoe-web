# Build a sign-up form that follows best practice

Use cross-platform browser features to build secure, accessible, easy-to-use sign-up forms.

Good sign-up design matters most on poor connections, mobile, time pressure, or stress. Poor sign-up forms get high bounce rates, losing customers and users, not only sign-ups.

## How to implement

These are the most important guidelines for successful sign-up forms.

### Use meaningful, valid HTML

Use the elements and attributes built for forms:

-   `<form>`, `<input>`, `<label>`, and `<button>`
-   `type`, `autocomplete`, and `inputmode`

These enable built-in browser features, improve accessibility, and add meaning to markup.

### Use the `<label>` element to label form fields for data entry

Label an `<input>`, `<select>`, or `<textarea>` with a `<label>`, setting `for` to the input's `id`.

### Make the most of HTML attributes

Help users enter data: use the appropriate `<input>` with a `type` attribute to show the right mobile keyboard and enable basic validation.

Always use `type="email"` for email addresses and `type="tel"` for phone numbers.

Every `<input>`, `<select>`, and `<textarea>` SHOULD have an appropriate `autocomplete` attribute to improve accessibility and reduce re-entry.

Username and email inputs hold identifiers, not prose. Add `spellcheck="false"` so the browser does not rewrite them and break the account match. `autocorrect` and `autocapitalize` are always disabled for `input type="email"`, but are required for non-email usernames.

### Make buttons helpful

Use `<button>` for buttons. You can also use `<input type="submit">`, but do not use a `div` or another element as a button. Buttons provide accessible behavior, form submission, and easy styling.

Give each submit button a clear label that says what it does, e.g. Create account or Sign up, not Continue or Submit.

### Use a single name input where possible

Use one name input unless you must store given names, family names, honorifics, or other parts separately. One input simplifies forms, cut-and-paste, and autofill. Use `autocomplete="name"` for a single name input.

```html
<input type="text" id="full-name" name="full-name" autocomplete="name">
```

Allow international names: avoid validation regexes matching only Latin characters, which exclude non-Latin names and addresses. Use Unicode letter matching and secure backend Unicode input/output. Modern browsers support Unicode regex.

### Show sign-up progress

For each step, use headings and descriptive button labels stating what to do now and next.

Use `enterkeyhint` on form inputs to set the mobile keyboard enter key label. For example, use `enterkeyhint="previous"` and `enterkeyhint="next"` in a multi-page form, `enterkeyhint="done"` for the final input, and `enterkeyhint="search"` for a search input.

### Help users avoid re-entering sign-up data

Add appropriate `autocomplete` values in sign-up forms.

This lets browsers securely store and autofill sign-up details. Without autocomplete, users may keep a physical record of sign-up details or store them insecurely on their device.

### Validate carefully

Validate input in real time and before form submission. Use `type="email"` so the browser validates email format automatically. For passwords, use a `pattern` attribute to enforce strength requirements and give clear error messages when validation fails. Add `required` to mandatory fields to prevent empty submissions.

### Put sign-up in its own `<form>` element

Always get user data with `<form>`

Do not wrap inputs in a `<div>` and submit only with JavaScript. A `<form>` element makes your site accessible to screen readers and assistive devices, enables built-in browser features, simplifies basic sign-up for older browsers, and works without JavaScript.

### Don't double up inputs

Some sites ask for emails or passwords twice; this reduces errors for a few users but adds work for all and increases abandonment. Asking twice also makes no sense when browsers autofill emails or suggest strong passwords. Let users confirm their email address (you must do that anyway) and make password reset easy.

### Keep passwords private—but enable users to see them if they want

Use `type="password"` to hide password text and identify password inputs. (Browsers use various techniques to identify input roles and decide whether to offer to save passwords.)

Add a Show password toggle so users can check the text they entered.

### Give mobile users the right keyboard

Use `<input type="email">` to give mobile users the right keyboard and enable basic browser validation of email addresses. No JavaScript is required.

For a telephone number instead of an email address, `<input type="tel">` shows a telephone keypad on mobile. You can also use `inputmode` where necessary: `inputmode="numeric"` is ideal for PIN numbers.

### Prevent mobile keyboard from obstructing the Sign up button

Mobile keyboards may cover the form or partly obscure the Sign up button; users may give up before noticing.

Where possible, show only email (or phone), password, and Sign up at the top; put other content below.

### Help users to avoid re-entering data

Help browsers store data correctly and autofill inputs so users need not remember email and password values. This is crucial for high-abandonment email inputs and important on mobile. Two parts:

1.  The `autocomplete`, `name`, `id`, and `type` attributes help browsers identify input roles and store data for later autofill. Modern browsers also require a stable `name` or `id` value (not randomly generated on each page load or deployment) and a `<form>` with a `submit` button before they store data for autofill.
1.  The `autocomplete` attribute helps browsers autofill inputs correctly with stored data.

For email inputs, use `autocomplete="username"`. Modern browser password managers recognize `username`, even when you use `type="email"` and want `id="email"` and `name="email"`. For password inputs, use the appropriate `autocomplete` value to help browsers distinguish new and current passwords.

### Use autocomplete="new-password" for a new password

MANDATORY: For a sign-up form, use `autocomplete="new-password"`.

```html
<!-- new-password prevents password managers from auto-filling an existing password into this field -->
<input type="password" id="new-password" name="new-password" autocomplete="new-password" required>
```

### Enable the browser to suggest a strong password

Modern browsers use heuristics to decide when to show the password manager UI and suggest a strong password.

Built-in password generators remove the need to judge a "strong password": browsers store passwords securely and autofill them, so users need not remember or enter them. Built-in generators also encourage unique, strong passwords and reduce reuse of compromised passwords.

### Help save users from accidentally missing inputs

Add `required` to email and password fields; modern browsers prompt and focus missing data automatically.

### Allow password pasting

Some sites do not allow pasting into password inputs.

Disallowing pasting annoys users, encourages memorable (easier to compromise) passwords, and, according to groups such as the UK National Cyber Security Centre, may reduce security. Users discover the block only after trying, so it avoids no clipboard vulnerabilities.

### Offer third-party login

Many users prefer email and password, but also let users sign in with a third-party identity provider (federated login).

For users who create an account with federated login, you need not ask for, communicate, or store passwords.

Federated login may also provide verified profile information (such as an email address), so the user need not enter it and you need not verify it. Federated login also makes it easier for users with a new device.

### Take care with usernames

Do not require a username unless needed. Let users sign up and in with only an email (or phone) and password, or federated login; do not force a username.

If usernames are required, do not impose unreasonable rules or stop users from updating them. On the backend, generate a unique ID per account, not one based on personal data such as username.

Also use `autocomplete="username"` for usernames.

### Fallback strategies

Email, telephone, and URL <input> types: Widely available (Baseline 2015-07-29). Chrome 5 (May 2010), Edge 12 (Jul 2015), Firefox 4 (Mar 2011), Safari 5 (Jun 2010), Safari iOS 3 (Jun 2009).

inputmode: Widely available (Baseline 2021-12-07). Chrome 66 (Apr 2018), Edge 79 (Jan 2020), Firefox 95 (Dec 2021), Safari 12.1 (Mar 2019), Safari iOS 12.2 (Mar 2019).

autocorrect: Newly available (Baseline 2026-09-11). Chrome 153 (Sep 2026), Edge 153 (Sep 2026), Firefox 136 (Mar 2025), Safari 14.1 (Apr 2021), Safari iOS 14.5 (Apr 2021).

Autofill is a progressive enhancement. Without autofill support, users must enter sign-up credentials manually. Semantic HTML constraints (such as `type`, `inputmode`, and `required`) still validate input and show the correct virtual keyboards.