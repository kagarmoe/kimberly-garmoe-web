# Build an address form that follows best practice

Create a form that makes address entry easy on desktop and mobile. Use built-in autofill, validation, and data entry constraints.

## How to implement

Key guidelines for successful address forms:

### Use meaningful, valid HTML

Use elements and attributes built for forms:

-   `<form>`, `<input>`, `<label>`, and `<button>`
-   `type`, `autocomplete`, and `inputmode`

These enable built-in browser functionality, improve accessibility, and add meaning to markup.

### Use the `<label>` element to label form fields for data entry

To label `<input>`, `<select>`, or `<textarea>`, use `<label>`. Give label `for` attribute same value as input `id`.

### Make the most of HTML attributes

Ease data entry with appropriate `<input>` and `type` attribute. This gives right mobile keyboard and basic browser validation.

Always use `type="email"` for email addresses and `type="tel"` for phone numbers.

```html
<!-- type="email"/"tel" gives mobile users the right keyboard and enables built-in validation -->
<input type="email" id="email" name="email" autocomplete="email" required>
<input type="tel" id="phone" name="phone" autocomplete="tel">
```

Every `<input>`, `<select>`, and `<textarea>` SHOULD have appropriate `autocomplete` attribute to improve accessibility and avoid re-entry.

### Make buttons helpful

Use `<button>` for buttons; `<input type="submit">` also works. Do not use `div` or another element as a button. Buttons give accessible behavior, built-in submission, and easy styling.

Give each submit button value saying what it does. For each checkout step, use descriptive call-to-action showing progress and making next step obvious. For example, label the delivery address button **Proceed to Payment**, not **Continue** or **Save**.

### Use a single name input where possible

Use one name input unless you must store given names, family names, honorifics, or other parts separately. One input simplifies forms, cut-and-paste, and autofill. Use `autocomplete="name"`.

```html
<input type="text" id="fullname" name="fullname" autocomplete="name">
```

Allow international names. Avoid Latin-only regular expressions, which exclude non-Latin names and addresses. Use Unicode letter matching, and ensure the backend handles Unicode securely as input and output. Modern browsers support Unicode in regular expressions.

### Allow for a variety of address formats

Address formats vary, even within one country. Do not assume "normal" addresses.

Use single `<textarea>` for street address if possible.

```html
<!-- textarea handles multi-line international address formats that split inputs can't accommodate -->
<textarea id="address" name="address" autocomplete="street-address" required></textarea>
```

This is most flexible option for local and international address formats.

If the data model needs separate lines, use one `<input>` per line with `address-line1`, `address-line2` (and `address-line3` if needed) `autocomplete` tokens so autofill works. Do not split the street address across inputs lacking these tokens, and require only the first line.

```html
<!-- Alternative: one input per line, each with its own autocomplete token -->
<input type="text" id="address-line1" name="address-line1" autocomplete="address-line1" required>
<input type="text" id="address-line2" name="address-line2" autocomplete="address-line2">
```

### Help save users from accidentally missing data fields

Add `required` to mandatory fields.

```html
<input type="text" id="city" name="city" autocomplete="address-level2" required>
```

### Fallback strategies

Baseline status for html.elements.input.autocomplete capability: Widely available. It's been Baseline since 2015-07-29.
Supported by: Chrome 14 (Sep 2011), Edge 12 (Jul 2015), Firefox 4 (Mar 2011), and Safari 6 (Jul 2012).

Autofill is progressive enhancement. In browsers without autofill, users manually enter address. Semantic HTML constraints (`type`, `inputmode`, `required`) still work as standard form validation.
