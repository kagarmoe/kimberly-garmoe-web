# Form-Associated Custom Elements

Don't use hidden `<input>` to pass custom control's value to form. Use **Form-Associated Custom Elements** (FACE). With `formAssociated` and `ElementInternals`, element submits its own value, participates in validation, and reflects form state natively.

```javascript
class RatingInput extends HTMLElement {
  // MANDATORY: opt in. Without this, attachInternals() form APIs are unavailable.
  static formAssociated = true;

  #internals;
  #value = '';

  constructor() {
    super();
    this.#internals = this.attachInternals();
    this.attachShadow({ mode: 'open', delegatesFocus: true });
  }

  connectedCallback() {
    // Validate initial state once attributes (such as `required`) are present.
    this.#validate();
  }

  get value() { return this.#value; }
  set value(v) {
    this.#value = v;
    // Push the value into the owning <form> for submission.
    this.#internals.setFormValue(v);
    this.#validate();
  }

  #validate() {
    if (this.hasAttribute('required') && !this.#value) {
      // Mark invalid and supply the native validation message + anchor.
      this.#internals.setValidity(
        { valueMissing: true },
        'Please choose a rating.',
        this.shadowRoot.querySelector('[tabindex]'),
      );
    } else {
      this.#internals.setValidity({}); // clear
    }
  }

  // Optional FACE lifecycle hooks:
  formResetCallback() { this.value = ''; }
  formDisabledCallback(disabled) {
    // Disable internal controls so they leave the tab order and ignore clicks.
    // Do NOT toggle `disabled` on `this`, or a `<fieldset disabled>` toggle will
    // leave the host permanently stuck with its own `disabled` attribute.
    for (const el of this.shadowRoot.querySelectorAll('button')) {
      el.disabled = disabled;
    }
  }
  formStateRestoreCallback(state) { this.value = state; }
}
customElements.define('rating-input', RatingInput);
```

Key points:

- `static formAssociated = true` is **MANDATORY**. It enables form-related `ElementInternals` methods and `formXxxCallback` lifecycle.
- `setFormValue(value)` submits value with no hidden input. Pass `FormData` for multi-value controls.
- `setValidity(flags, message, anchor)` integrates with native constraint validation: form will not submit while invalid, `:invalid`/`:valid` apply, and anchor element receives focus on report. Call `setValidity({})` to clear. Interaction-aware `:user-valid`/`:user-invalid` pseudo-classes are *not* consistently wired for form-associated elements across browsers — verify support before relying on them. Don't assume they track user interaction as they do for native controls.
- Implement `formResetCallback`, `formDisabledCallback`, and `formStateRestoreCallback` so element behaves like native control on reset, `fieldset[disabled]`, and back/forward autofill restore. In `formDisabledCallback(disabled)`, disable internal controls (or remove them from tab order and ignore input). Don't set `disabled` on host: setting host attribute inside callback prevents re-enabling when ancestor `<fieldset>` is re-enabled, and host already matches `:disabled` automatically.
- Follow platform conventions for dispatched events. Prefer built-in `input` and `change` events to custom ones. `input` fires when value changes due to user action (typing, dragging slider); `change` fires once per stream of changes on commit (releasing slider, blurring field). Construct them with `InputEvent` and `Event` respectively.

## Accessibility considerations

If custom element directly handles interaction, or acts as group for individual controls, ensure it has role and conveys state information (when handling interaction directly). Use appropriate ElementInternals properties.

```js
this.#internals.role = 'group';
```

Don't apply accessible name directly with ElementInternals unless custom element contains its own visible label (which may apply to single checkbox-like custom elements). Doing so would likely override any accessible name set on custom element, e.g. one from HTML label's `for` attribute.

## Fallback strategies

Baseline for Form-associated custom elements: Widely available since 2023-03-27.
Supported by: Chrome 77 (Sep 2019), Edge 79 (Jan 2020), Firefox 98 (Mar 2022), and Safari 16.4 (Mar 2023).

Feature-detect `static formAssociated` support before relying on it: `'attachInternals' in HTMLElement.prototype && 'setFormValue' in ElementInternals.prototype`. Where unavailable, fall back to visually-hidden native `<input>` synced to control's value so form still submits. This is one case where hidden-input pattern is justified.
