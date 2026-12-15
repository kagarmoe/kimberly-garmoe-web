# Build a sign-in form that follows best practice

Use cross-platform browser features to build secure, accessible, easy-to-use sign-in forms.

Good sign-in forms are critical for people on poor connections, on mobile, in a hurry, or under stress. Poor forms get bounces that can lose customers, not just miss a sign-in.

## How to implement

These are the most important guidelines for successful sign-in forms.

### Use meaningful, valid HTML

Use the elements and attributes built for forms:

- `<form>`, `<input>`, `<label>`, and `<button>`
- `type`, `autocomplete`, and `inputmode`

These enable built-in browser functionality, improve accessibility, and add meaning to markup.

### Use the `<label>` element to label form fields for data entry

To label an `<input>`, `<select>`, or `<textarea>`, use `<label>`. Give the label's `for` attribute the same value as the input's `id`.

### Make the most of HTML attributes

Use appropriate `<input>` and `type` for right mobile keyboard and basic browser validation.

Always use `type="email"` for email addresses and `type="tel"` for phone numbers.

Give every `<input>`, `<select>`, and `<textarea>` an appropriate `autocomplete` attribute to improve accessibility and avoid re-entry.

Username and email inputs hold identifiers, not prose. Add `spellcheck="false"` so the browser does not rewrite them into a value the account does not match. `autocorrect` and `autocapitalize` are always disabled for `input type="email"` but required for non-email usernames.

### Make buttons helpful

Use `<button>` for buttons; `<input type="submit">` also works. Do not use a `div` or other element as button. Buttons provide accessible behavior, built-in submission, and easy styling.

Give each submit button a value that says what it does. Use a clear label, such as **Sign In** instead of **Continue** or **Submit**.

### Use a single name input where possible

Use one name input unless you must store given names, family names, honorifics, or other name parts separately. One input simplifies forms, cut-and-paste, and autofill. Use `autocomplete="name"`.

```html
<input type="text" id="fullname" name="fullname" autocomplete="name">
```

Allow international names. Avoid Latin-only regular expressions, which exclude non-Latin names and addresses. Use Unicode letter matching, and ensure backend handles Unicode securely as input and output. Modern browsers support Unicode in regular expressions.

### Show sign-in progress

For each sign-in step, use headings and descriptive button values that say what to do now and next.

Use `enterkeyhint` to set the mobile keyboard enter key label. For example, use `enterkeyhint="previous"` and `enterkeyhint="next"` in a multi-page form, `enterkeyhint="done"` for the final input, and `enterkeyhint="search"` for search.

### Help users avoid re-entering sign-in data

Add appropriate `autocomplete` values in sign-in forms, using the `autocomplete` attribute on each field.

This lets browsers store credentials securely and autofill correctly. Without autocomplete, users may keep a written record or store credentials insecurely.

### Validate carefully

Validate entry in real time and before submission. Use `type="email"` for email inputs; the browser validates the format. Add `required` to mandatory fields to prevent empty submissions.

### Put sign-in in its own `<form>` element

Use `<form>` for data entry.

Do not wrap inputs in `<div>` with JavaScript-only submission. Prefer `<form>`: it supports screen readers and assistive devices, enables browser features, simplifies basic sign-in for older browsers, and works if JavaScript fails.

### Don't double up inputs

Some sites require emails or passwords twice. That reduces errors for few users, adds work for all, and increases abandonment. It also conflicts with autofill and password suggestions. Instead, let users confirm their email address and make password reset easy.

### Keep passwords private—but enable users to see them if they want

Password inputs should have `type="password"` to hide text and identify password fields. (Browsers use various techniques to detect input roles and decide whether to offer password saving.)

Add a **Show password** toggle and a **Forgot password** link.

### Give mobile users the right keyboard

Use `<input type="email">` for the right mobile keyboard and basic browser email validation, with no JavaScript.

For telephone numbers, `<input type="tel">` enables a telephone keypad on mobile. Where needed, use `inputmode`; `inputmode="numeric"` suits PIN numbers.

### Prevent mobile keyboard from obstructing the Sign in button

Mobile keyboards may cover the form or Sign in button, and users may give up before noticing.

Where possible, show only email (or phone), password, and Sign in button at top of page. Put other content below.

### Help users to avoid re-entering data

Help browsers store data and autofill inputs so users need not remember credentials. This matters on mobile and especially for email inputs, which have high abandonment. Two parts:

1.  `autocomplete`, `name`, `id`, and `type` help browsers understand input roles and store data for autofill. Modern browsers also require a stable `name` or `id` (not randomly generated per load or deployment), inside a `<form>` with a `submit` button.
1.  `autocomplete` enables correct autofill from stored data.

For email inputs, use `autocomplete="username"`; modern password managers recognize `username`, even though you use `type="email"` (and may use `id="email"` and `name="email"`). For passwords, use `autocomplete="new-password"` or `autocomplete="current-password"`.

### Use autocomplete="current-password" for an existing password

MANDATORY: Use `autocomplete="current-password"` for the password input in a sign-in form. This tells the browser to use the current password stored for the site.

For a sign-in form:

```
<input type="password" autocomplete="current-password" id="current-password" …>
```

### Enable the browser to suggest a strong password

Modern browsers use heuristics to decide when to show password manager UI and suggest a strong password.

Built-in password generators mean users and developers need not define a "strong password". Browsers store and autofill passwords, so users need not remember them. Generators also encourage unique, strong passwords over reused compromised ones.

### Help save users from accidentally missing inputs

MANDATORY: Add `required` to both email and password fields. Modern browsers prompt and set focus for missing data.

```html
<input type="email" id="email" name="email" autocomplete="username" required>
<input type="password" id="password" name="password" autocomplete="current-password" required>
```

### Allow password pasting

Some sites block pasting into password inputs.

Blocking pasting annoys users, encourages memorable (easier to compromise) passwords, and may reduce security, according to organizations such as the UK National Cyber Security Centre. Users learn of the block only after trying, so it does not avoid clipboard vulnerabilities.

### Fallback strategies

Baseline status for Email, telephone, and URL <input> types: Widely available. It's been Baseline since 2015-07-29.
Supported by: Chrome 5 (May 2010), Edge 12 (Jul 2015), Firefox 4 (Mar 2011), Safari 5 (Jun 2010), and Safari iOS 3 (Jun 2009).

Baseline status for inputmode: Widely available. It's been Baseline since 2021-12-07.
Supported by: Chrome 66 (Apr 2018), Edge 79 (Jan 2020), Firefox 95 (Dec 2021), Safari 12.1 (Mar 2019), and Safari iOS 12.2 (Mar 2019).

Baseline status for autocorrect: Newly available. It's been Baseline since 2026-09-11.
Supported by: Chrome 153 (Sep 2026), Edge 153 (Sep 2026), Firefox 136 (Mar 2025), Safari 14.1 (Apr 2021), and Safari iOS 14.5 (Apr 2021).

Autofill is a progressive enhancement. In browsers without autofill, users enter credentials manually. Semantic HTML constraints (`type`, `inputmode`, `required`) still validate input and provide the correct virtual keyboards.
