# Conditionally Apply CSS Based on At-Rule Support

Use `@supports at-rule(@<at-rule name>) {…}` to apply CSS rules or declarations only if the browser supports an at-rule.
It can hold entire rules, or use CSS nesting to apply declarations conditionally.

```css
.foo {
  background: var(--accent-color);

  @supports at-rule(@property) {
    background-image: var(--rainbow-gradient);
    animation: sliding-rainbow 1s linear infinite;
  }
}
```

Do NOT use `@supports at-rule()` to apply only the detected at-rule itself.

```css
/* BAD: CSS already ignores rules the browser doesn't understand, so this is unnecessary */
@supports at-rule(@starting-style) {
  @starting-style {
    /* ... */
  }
}
```

## Detecting support for at-rules when `@supports at-rule()` isn’t appropriate { #detecting-at-rules-without-supports-at-rule }

Use this when `at-rule()` is unavailable due to browser support or deeper detection needs.

### Try properties, values, or selectors first

`@supports` already detects properties, values, and selectors (via `@supports selector(...)`).
Often, detect feature support with these without checking the at-rule itself.

For example, instead of `@supports at-rule(@function)`, use `@supports (color: --foo())` to detect custom function support.

In other cases, pseudo-classes or pseudo-elements exist only when an at-rule is supported; use them to detect support.

### Detecting container query types { #supports-container-types }

`at-rule()` ONLY detects at-rules by **name**.
It does NOT detect other syntax or descriptors.
This does not work:

```css
@supports at-rule(@container style(--a: 1)) {
  /* ... */
}
```

For many container query types, use `container-type` with a suitable value.
E.g. `@supports (container-type: scroll-state)` for scroll-state, `@supports (container-type: size)` for size, or `@supports (container-type: anchored)` for `anchored()` queries.

Style queries have no `container-type`.
IMPORTANT: Do NOT try `@supports (container-type: style)` to detect style query support; it fails.

Try an always-true style query instead:

```css
@container style(--a: 1) or (not (style(--a: 1))) {
  /* Rules here will only be applied if style queries are supported */
}
```

This matches in any browser supporting style queries, whatever property name/value you use, provided both parts use the same.

### Registered custom properties (`@property`) { #supports-atproperty }

If conditional CSS reduces to one property, use a dedicated custom property registered for this purpose:

```css
/* Use a custom property to conditionally include the dash animation */
@property --progress-dash-animation {
  syntax: "*";
  inherits: false;
  initial-value: , progress-dash 3s ease-in-out infinite;
}

.spinner {
  /* The dash animation is only included if @property is supported */
  animation:
    progress-spin var(--_used-spinner-duration) linear infinite
    var(--progress-dash-animation, );
}
```


For general use, register a non-inheriting property and set it to ` ` (a space) on the root:

```css
@property --supports-atproperty {
	syntax: "*";
	inherits: false;
}

:root {
	--supports-atproperty: ;
}

body {
  /* The background is only applied if @property is supported */
	background: var(--supports-atproperty, green);
}
```

Notes:
- Both work only if whitespace is an acceptable alternative; otherwise use JS below.
- The general solution depends on non-inheritance, so it fails for declarations on the root element.

### Using JavaScript as a last resort

For entire at-rules, check for interfaces in JavaScript.
E.g. if `globalThis.CSSFunctionRule` is defined, `@function` is supported.

For deeper tests (e.g. certain preludes, nested rules, descriptors), set up a test and check parsing:

```js
const sheet = new CSSStyleSheet();
sheet.replaceSync(`
  @page {
    @top-left {
      content: "test";
    }
  }
`);
const SUPPORTS_PAGE_MARGINS = Boolean(sheet.cssRules[0]?.cssRules?.[0]);
```

IMPORTANT:
- When using JS to detect CSS feature support, do NOT apply styles from JS. Apply a class to the root element and branch on it in CSS.
- Container queries parse even with an unrecognized prelude; the CSSOM has no way to detect support for some container query types.
- Do NOT use `CSS.registerProperty` to detect `@property` support; its support is slightly broader.

## Fallback strategies

Support for at-rule(): Limited availability.
Supported: Chrome 148 (May 2026), Edge 148 (May 2026), Firefox 157 (Sep 2026).
Unsupported: Safari.

Unless within your support target, **ONLY** use `@supports (at-rule())` to detect at-rules with narrower support than `@supports (at-rule())` itself.

To apply CSS based on at-rules that shipped before this feature, use [the guidance above](#detecting-at-rules-without-supports-at-rule).

To detect support for `@supports at-rule()` _itself_, use an at-rule guaranteed in all supporting browsers, such as `@supports at-rule(@media) { ... }`.
