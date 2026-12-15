# Build a payment form that follows best practice

Payment forms are most critical part of checkout. Poor payment form design is common cause of shopping cart abandonment.

Create form makes it easy for users to enter payment details on desktop and mobile. Ensure form uses built-in browser features for autofill, validation, and data entry constraints.

## How to implement

These are most important guidelines for successful payment forms.

### Use meaningful, valid HTML

Use elements and attributes built for forms:

- `<form>`, `<input>`, `<label>`, and `<button>`
- `type`, `autocomplete`, and `inputmode`

These enable built-in browser functionality, improve accessibility, and add meaning to markup.

### Use the `<label>` element to label form fields for data entry

To label `<input>`, `<select>`, or `<textarea>`, use `<label>`. Associate label with input by setting label's `for` attribute to input's `id` value.

### Make the most of HTML attributes

Make data entry easy. Use appropriate `<input>` element with `type` attribute to provide right mobile keyboard and enable basic browser validation.

Always use `type="email"` for email addresses and `type="tel"` for phone numbers.

```html
<!-- type="email"/"tel" gives mobile users the right keyboard and enables built-in validation -->
<input type="email" id="email" name="email" autocomplete="email" required>
<input type="tel" id="phone" name="phone" autocomplete="tel">
```

Every `<input>`, `<select>`, and `<textarea>` element SHOULD have appropriate `autocomplete` attribute. This improves accessibility and helps users avoid re-entering data.

### Make buttons helpful

Use `<button>` for buttons. You can use `<input type="submit">`, but don't use `div` or other element acting as button. Button elements provide accessible behavior, built-in form submission, and easy styling.

Give each form submit button value says what it does. For each checkout step, use descriptive call-to-action shows progress and makes next step obvious. E.g., label submit button on your delivery address form **Proceed to Payment**, not **Continue** or **Save**.

### Use a single name input where possible

Let users enter their name in single input, unless you have good reason to store given names, family names, honorifics, or other name parts separately. Single name input makes forms less complex, enables cut-and-paste, and simplifies autofill. Use `autocomplete="name"` for single name input.

```html
<input type="text" id="fullname" name="fullname" autocomplete="name">
```

Allow international names. For validation, avoid regular expressions match only Latin characters. Latin-only excludes users with names or addresses containing non-Latin characters. Allow Unicode letter matching instead, and ensure your backend supports Unicode securely for input and output. Modern browsers support Unicode in regular expressions well.

### Allow for a variety of address formats

When adding address fields in payment form, consider variety of address formats, even within one country. Don't assume "normal" addresses.

If your data requirements allow, consider single `<textarea>` element for address. This is most flexible option for local and international address formats.

### Use autocomplete for billing address

By default, set billing address to same as delivery address. Reduce visual clutter by providing link to edit billing address (or use summary and details elements) instead of showing billing address in form.

Use appropriate autocomplete values for billing address, as for shipping address, so user does not enter data twice. Add prefix word to autocomplete attributes if inputs with same name have different values in different sections. E.g.:

```html
<!-- Prefix with shipping or billing; note that the valid token is address-line1 (no hyphen before the digit) -->
<input autocomplete="shipping address-line1" ...>
...
<input autocomplete="billing address-line1" ...>
```

### Show checkout progress

For each step toward payment, use page headings and descriptive button values make clear what to do now and what checkout step is next.

Use `enterkeyhint` attribute on form inputs to set mobile keyboard enter key label. E.g., use `enterkeyhint="previous"` and `enterkeyhint="next"` in multi-page form, `enterkeyhint="done"` for final input, and `enterkeyhint="search"` for search input.

### Help users avoid re-entering payment data

Add appropriate `autocomplete` values in payment card forms. Without autocomplete, users may keep physical record of payment card details or store them insecurely.

```html
<!-- cc-number tells autofill this is a card number, not a generic number field -->
<!-- inputmode="numeric" gives a numeric keyboard without the increment/decrement spinner -->
<!-- DO NOT use type="number" — it adds increment/decrement controls and strips leading zeros -->
<input id="cc-number" name="cc-number" type="text" autocomplete="cc-number"
       inputmode="numeric" maxlength="50" pattern="[\d ]{10,30}" required>

<!-- cc-name autofills with the name exactly as it appears on the card; Unicode pattern allows international names -->
<input id="cc-name" name="cc-name" type="text" autocomplete="cc-name"
       maxlength="50" pattern="[\p{L} \-\.]+" required>

<!-- cc-exp autofills the full expiry date as MM/YY -->
<!-- MANDATORY: Place format hints above the input so autocomplete popovers or virtual keyboards do not obscure them during editing -->
<span id="exp-hint" class="hint">Format: MM/YY</span>
<input id="cc-exp" name="cc-exp" type="text" autocomplete="cc-exp"
       aria-describedby="exp-hint" maxlength="5" required>

<!-- cc-csc autofills the security code; DO NOT use type="password" here -->
<input id="cc-csc" name="cc-csc" type="text" autocomplete="cc-csc"
       inputmode="numeric" maxlength="4" pattern="[0-9]{3,4}" required>
```

### Show format hints above the input

Where field needs format (e.g. `MM/YY` expiry date), put hint in visible element **above** input and link them with `aria-describedby`, as in `cc-exp` example above. Mobile keyboards or autofill popover easily hide hints below input when user needs them.

Don't rely on `placeholder` as only format hint, and never use it instead of `<label>`. Placeholder text is hidden as soon as user types, so it can't be checked while editing. Placeholder is fine as extra cue alongside label and persistent hint.

### Don't mask the security code

Use `type="text"` with `inputmode="numeric"` for card security code, not `type="password"`. Users can't check masked three- or four-digit code for typos, so mistyped digit is not caught until payment is declined. Masking adds little protection because code is printed on card user holds.

### Use a single input for payment card and phone numbers

Use single input for payment card and phone numbers; don't split number into parts. This makes entry easier, simplifies validation, and enables browser autofill. Consider same for other numeric data e.g. PIN and bank codes.

### Validate carefully

Validate data entry in realtime and before form submission. One way is to add pattern attribute to payment card input. If user submits payment form with invalid value, browser shows warning and focuses input.

However, your pattern regular expression must handle range of payment card number lengths: from 14 digits (or possibly fewer) to 20 (or more). Card security codes (also known as CSC, CVC, CVV, or other names) contain 3 or 4 digits.

Allow spaces when users enter new payment card number, since cards display numbers with spaces. This is friendlier (you don't have to tell users "they did something wrong"), less likely to interrupt conversion, and simple to remove before processing.

### Help save users from accidentally missing data fields

Add `required` attribute to mandatory fields. Modern browsers prompt and set focus for missing data.

## Fallback strategies

Baseline for enterkeyhint: Widely available since 2021-11-02.
Supported by: Chrome 77 (Sep 2019), Edge 79 (Jan 2020), Firefox 94 (Nov 2021), Safari 13.1 (Mar 2020), and Safari iOS 13.4 (Mar 2020).

Baseline for Email, telephone, and URL <input> types: Widely available since 2015-07-29.
Supported by: Chrome 5 (May 2010), Edge 12 (Jul 2015), Firefox 4 (Mar 2011), Safari 5 (Jun 2010), and Safari iOS 3 (Jun 2009).

Baseline for inputmode: Widely available since 2021-12-07.
Supported by: Chrome 66 (Apr 2018), Edge 79 (Jan 2020), Firefox 95 (Dec 2021), Safari 12.1 (Mar 2019), and Safari iOS 12.2 (Mar 2019).

Autofill is progressive enhancement. In browsers without autofill, users manually enter payment details. Semantic HTML constraints (e.g. `type`, `inputmode`, `pattern`, and `required`) still validate user input and provide correct virtual keyboards.
