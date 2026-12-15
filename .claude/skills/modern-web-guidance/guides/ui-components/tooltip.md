# Show a tooltip when hovering

A tooltip shows related information without leaving context: a definition, an icon-only button action, or form field guidance.

## Should you use a tooltip?

A toggletip is a small button, usually an "i" or "?" icon beside a control or content. It reveals more information. Choose by importance and length:

- Tooltip (on the control): short clarification of the control action. Missing it costs little.
- Toggletip (an "i" or "?" beside the control or content): information users may want but rarely need every time, such as why a field is required, how a total was computed, what a policy means, or anything longer than a phrase. A toggletip needs a visible affordance so every user can find it deliberately, including touch and screen reader users. See below.
- Inline content: information most users need to act or while acting (password rules while typing, a value they copy). A popover closes on click or focus elsewhere.

## Creating the tooltip

Add `popover="hint"` to a `<div>` or other semantically appropriate element. Opening a hint hides other `popover="hint"` tooltips, not `auto` or `manual` tooltips. It handles nested tooltip dismissal and light-dismisses on clicks or focus outside.

The tooltip needs a unique `id`:

```html
<!-- MANDATORY: The tooltip element must have popover="hint" so it light-dismisses
     without closing unrelated auto or manual popovers. -->
<div popover="hint" id="tooltip">Tooltip content</div>
```

Hovering or focusing an `<a>` or `<button>` shows interest. That element needs an `interestfor` attribute matching the tooltip `id`:

```html
<!-- The `interestfor` attribute can be applied to a `<button>` element: -->
<button interestfor="tooltip">Tooltip trigger</button>

<!-- The `interestfor` attribute can also be applied to an `<a>` element (href is an example): -->
<a interestfor="tooltip" href="/docs/dom">Tooltip trigger</a>
```

The trigger needs a visible indicator of more information.

### Accessibility

`interestfor` wires hint popovers (`popover="hint"`) for assistive technology from target content. A plain hint (text and images only) becomes the trigger's accessible description, or its name if none. A rich hint (headings, links, or interactive content) gets at least role `tooltip`; while open, the trigger gets `aria-expanded` and `aria-details`, and the hint follows the trigger in tab order.

Browsers and screen readers do not expose this consistently. Add explicit ARIA:

- Hint repeating the trigger's accessible name (e.g. icon-only button with `aria-label="Bold"` and a "Bold" tooltip): add nothing.
- Hint on a trigger with no visible label (e.g. icon-only button without `aria-label`): point `aria-labelledby` on the trigger at the hint so it becomes the name.
- Hint whose trigger also opens it on activation (toggletip, or any hint-only button: give it `popovertarget` with `popovertargetaction="show"`): put `role="tooltip"` on the hint and `aria-expanded` on the trigger, synced from the popover `toggle` event. The expanded state signals availability and open state. Put the hint immediately after the trigger in the DOM so reading keys reach it when open.
- Hint whose trigger acts otherwise on activation (link, or button with its own action): put `role="tooltip"` on the hint and `aria-describedby` on the trigger, never `aria-expanded`. "Collapsed" suggests `Enter` expands it, but `Enter` navigates or acts. Users must be able to miss the hint: a hovercard previews the destination; a tooltip on an action button describes the action.
- DO NOT attach an activation-opening hint to a control already using `aria-expanded` (e.g. menu button); give the hint its own trigger.
- DO NOT move focus to the target on interest (no `autofocus`, no `focus()` in an `interest` listener). Moving focus on interest fails WCAG 3.2.1 (On Focus).

Some screen readers (e.g. NVDA browse mode) skip descriptions in page navigation, so description hints must hold only skippable content: link previews and action-control tooltips qualify; needed content belongs in a toggletip or inline.

Use a short script, not hand-authored attributes. Keep markup declarative with the same rules for every hint. The script should:

1. Run in every browser before the `interestfor` polyfill, after DOM parsing, and expose a function to rerun for later content. Scan upfront: a browse-mode screen reader user needs attributes before interaction. Lazy wiring on `focus` or `interest` is too late. Waiting for the polyfill is too late: it wires ARIA only on `load` and adds no `role="tooltip"` to plain hints.
2. For each `[interestfor]` trigger whose target has `popover="hint"`, normalize whitespace and compare hint text with the trigger's accessible name (`aria-labelledby` targets, else `aria-label`, else text content with image `alt`, else `title`). Equal: do nothing. Otherwise set `role="tooltip"` on the hint if it has no role.
3. If the trigger has no name, point `aria-labelledby` at the hint unless present. Otherwise, if the trigger also opens it on activation (`popovertarget` or `commandfor` naming it), set `aria-expanded` to the popover state (`:popover-open`) unless present, and record owned triggers. If not, point `aria-describedby` at the hint unless present.
4. Sync `aria-expanded` from the popover `toggle` event in every browser with one capturing listener on `document`, updating every script-owned trigger with matching `interestfor`. The `interestfor` polyfill does not sync `aria-expanded` on plain-text hints or toggletips opened via `popovertarget`.

Common mistakes:

- `toggle` does not bubble. A bubbling `document` listener never fires. Use capture phase or one listener per popover.
- Sync `aria-expanded` from `toggle`, not `interest`/`loseinterest`. The popover is the source of truth: `Escape`, light dismiss, or another invoker can close it; triggers can share one hint.
- A hidden popover is a valid `aria-describedby` or `aria-labelledby` target. Do not force it open or duplicate text to make it "visible".
- Do not add `aria-haspopup` or a live region to any hint.
- Do not override author ARIA: existing `aria-describedby`, `aria-labelledby`, or `aria-expanded` on the trigger wins.

### Accessibility Constraints (WCAG 1.4.13)

Even with `interestfor` handling semantics, you MUST satisfy WCAG 1.4.13 (Content on Hover or Focus):
- Dismissible: Users must dismiss the tooltip without moving pointer hover or keyboard focus (e.g. press `Escape`). Native `popover` handles this binding automatically.
- Hoverable: The pointer must move over the tooltip content without hiding it, so magnification users can read it safely.
- Persistent: The tooltip stays visible until the hover or focus trigger ends, the user dismisses it, or content becomes invalid.

### Positioning the tooltip

The tooltip uses CSS Anchor Positioning. Opening via `interestfor` makes the trigger an implicit anchor.

In browsers with native anchor positioning, `anchor-name` on the trigger and `position-anchor` on the tooltip are unnecessary. Position relative to the implicit anchor with `position-area`; handle flipping with `position-try-fallbacks`:```css
[popover] {
  /* Implicit anchor from interestfor: no anchor-name or position-anchor needed */
  position-area: block-start;
  position-try-fallbacks: flip-block;
  /* Override UA popover centering (`inset: 0; margin: auto`) so the tooltip sits adjacent to its anchor */
  inset: auto;
  margin: 0;
}
```

## Toggletips: an "i" or "?" button

Give a toggletip both triggers: `interestfor` opens on hover, focus, and long-press; `popovertarget` opens on click, tap, and `Enter`.

```html
<label>Shipping <input name="shipping"></label>
<!-- The name says what the button reveals; the "?" alone is not a name. -->
<button type="button" interestfor="shipping-help" popovertarget="shipping-help" popovertargetaction="show" aria-label="More about shipping">?</button>
<!-- Right after the trigger, so it reads in sequence. -->
<div id="shipping-help" popover="hint">Free shipping applies to orders over $50. Orders placed before 2pm ship the same day.</div>
```

- Use `popovertargetaction="show"`, not default `toggle`: hover usually opened the popover, and a toggle would close it on the next click. `Escape`, light dismiss, and loss of interest close it.
- Keep `popover="hint"`: hovering across a toggletip must not close an open menu, which `auto` would.
- Position like any tooltip. The button is the implicit anchor via either attribute.

## Fallback strategies

### Fallbacks & browser support for Interest invokers

Interest invokers: Limited availability. Chrome 149 (Jun 2026), Edge 149 (Jun 2026). Unsupported: Firefox, Safari.

Conditionally polyfill interest invokers with the `interestfor` NPM package. Prefer bundling over a CDN.

MANDATORY: Feature detect `interestForElement` on `HTMLButtonElement.prototype`. Load the polyfill only when native support is missing.

```html
<script type="module">
  if (!("interestForElement" in HTMLButtonElement.prototype)) {
    // CDN link only used for example, prefer bundling.
    await import("https://unpkg.com/interestfor@latest");
  }
</script>
```

### CSS Polyfill Caveats

The polyfill changes the CSS API:

- Pseudo-classes: The polyfill cannot define real `:interest-source` and `:interest-target` pseudo-classes; it applies `.interest-source` and `.interest-target` classes. MANDATORY: Combine them with `:is()` to support native and polyfilled states.

```css
/* Styles to apply when the effect is being previewed */
:is(:interest-source, .interest-source) { /* ... */ }
:is(:interest-target, .interest-target) { /* ... */ }
```

- CSS Properties: For `interest-delay`, `interest-delay-start`, and `interest-delay-end`, the polyfill requires CSS variables; it cannot read custom properties directly in all browsers.

```css
/* Adjust the start and end delay for interest invokers */
[interestfor] {
  --interest-delay-start: 0.2s;
  interest-delay-start: var(--interest-delay-start);
  --interest-delay-end: 0.1s;
  interest-delay-end: var(--interest-delay-end);
}
```

Set the initial delay to `0s` if an interest-triggered popover is already open and users may move through triggers quickly.

```css
.container:has([interestfor]:is(:interest-source, .interest-source)) [interestfor] {
  --interest-delay-start: 0s;
}
```

### Fallbacks & browser support for Popover

Popover: Newly available (Baseline 2025-01-27). Chrome 116 (Aug 2023), Edge 116 (Aug 2023), Firefox 125 (Apr 2024), Safari 17 (Sep 2023), Safari iOS 18.3 (Jan 2025).

The Popover API is mostly progressive enhancement, but top-layer promotion, light-dismiss, and `popovertarget` invocation have no CSS-only equivalent. Older browsers need a polyfill or manual fallback.

Polyfill: To support `popover` in old browsers, conditionally load [`@oddbird/popover-polyfill`](https://github.com/oddbird/popover-polyfill). MANDATORY: Feature detect `popover` on `HTMLElement.prototype`. Load it only when native support is missing; never unconditionally.

With a bundler or import map:

```js
// MANDATORY: Feature detect 'popover' on HTMLElement.prototype.
if (!Object.hasOwn(HTMLElement.prototype, "popover")) {
  import("@oddbird/popover-polyfill");
}
```

Without a package manager, import from a CDN: `"https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js"`.

Polyfill caveats:
- Do NOT use the `popover` IDL attribute before the polyfill fully loads. It is not mirrored, the polyfill misses the popover, and the property shadows the polyfill accessor permanently. Use `setAttribute()`/`removeAttribute()`.
- Styling caveat: The polyfill cannot define the real `:popover-open` pseudo-class; it applies `.\:popover-open`. MANDATORY: Combine both with `:is()` or `:where()`, or browsers without `:popover-open` discard the whole rule:

```css
[popover]:is(:popover-open, .\:popover-open) {
  display: block;
}
```

The polyfill patches `querySelector`, `querySelectorAll`, `matches`, and `closest` on documents and elements to match `.\:popover-open` when `:popover-open` is queried, so do not list both.

```js
// Good:
const isOpen = element.matches(':popover-open');
// Bad:
const isOpen = element.matches(':popover-open, .\:popover-open');
```

To hide popovers before the polyfill loads, use CSS:

```css
@supports not selector(:popover-open) {
  [popover]:not(.\:popover-open) {
    display: none;
  }
}
```

### Fallbacks & browser support for `popover="hint"`

popover="hint": Limited availability. Chrome 151 (Jul 2026), Edge 151 (Jul 2026), Firefox 153 (Jul 2026). Unsupported: Safari.

`@oddbird/popover-polyfill` does not polyfill `popover="hint"` where native `popover` (`auto`, `manual`) works. There, unknown `"hint"` defaults to `popover="manual"` (the HTML invalid value default). A tooltip opened by keyboard focus may stay open when another opens by pointer hover, unless the invoker explicitly dismisses it on loss of interest.

A toggletip can also open by click, with no interest to lose, so a `manual` fallback never closes. Where `hint` is unsupported, switch toggletips to `popover="auto"` as they open. This MUST happen in `beforetoggle`: the browser reads the popover type after that event, and changing the type of an open popover closes it. `beforetoggle` does not bubble; delegate with a capturing listener:

```js
// The `popover` property reports the state the browser actually uses: "manual" when `hint` is unsupported.
const probe = document.createElement("div");
probe.popover = "hint";
if (probe.popover !== "hint") {
  document.addEventListener("beforetoggle", ({ target, newState }) => {
    const toggletip = target.getAttribute("popover") === "hint"
      && document.querySelector(`[popovertarget="${CSS.escape(target.id)}"]`);
    if (newState === "open" && toggletip) {
      target.popover = "auto";
    }
  }, true);
}
```

### Fallbacks & browser support for Anchor positioning

Anchor positioning: Limited availability. Chrome 157 (Nov 2026), Edge 157 (Nov 2026), Safari 27 (Sep 2026). Unsupported: Firefox.

Without CSS Anchor Positioning, tethered elements such as `[popover]` overlays use default user-agent placement (centered in the viewport for popovers). If you need spatial tethering, conditionally load the polyfill or gate positioning rules with `@supports`.

#### Option 1: Polyfill (`@oddbird/css-anchor-positioning`)

To keep the element tethered in unsupported browsers, conditionally load `@oddbird/css-anchor-positioning`.

MANDATORY: Feature-detect via `CSS.supports("anchor-name: --a")` (or `"anchorName" in CSSStyleDeclaration.prototype`). Load the polyfill only when native support is missing; never unconditionally.

With a bundler or import map:

```js
// MANDATORY: Feature-detect anchor positioning support before loading the polyfill.
if (!CSS.supports("anchor-name: --a")) {
  import("@oddbird/css-anchor-positioning");
}
```

Without a bundler, import from a CDN in `<script type="module">`:

```html
<!-- MANDATORY: Conditionally install the anchor positioning polyfill -->
<script type="module">
  if (!CSS.supports("anchor-name: --a")) {
    import("https://unpkg.com/@oddbird/css-anchor-positioning");
  }
</script>
```

Polyfill caveats:
- No implicit anchors: The polyfill does not support implicit anchor associations (from `popovertarget`, `commandfor`, `interestfor`, or `showPopover({ source })`). You MUST set a unique explicit `anchor-name` on each trigger and matching `position-anchor` on the positioned element.
- No `position-area` with `position-try-fallbacks`: The polyfill does not support `position-area` with `position-try-fallbacks`. For polyfilled elements needing fallbacks, position with `anchor()` on inset properties (`top`, `left`, `right`, `bottom`) and `inset: auto` instead of `position-area`.
- Do not wrap polyfilled rules in `@supports`: Browsers without native anchor positioning evaluate `@supports (position-area: ...)` and `@supports (anchor-name: --a)` to `false` and discard the block before the polyfill processes it.

```css
.trigger {
  /* MANDATORY: Each trigger and positioned element pair must share a unique anchor name. */
  anchor-name: --my-trigger;
}

[popover].anchored-overlay {
  position-anchor: --my-trigger;
  /* MANDATORY: Use anchor() on inset properties rather than position-area when using the polyfill on elements needing position-try-fallbacks. */
  inset: auto;
  top: anchor(bottom);
  left: anchor(left);
  margin: 0;
}
```

#### Option 2: Progressive enhancement with `@supports` (no polyfill)

Without the polyfill, DO NOT set `inset: auto` or `margin: 0` unconditionally on a `[popover]` relying on `position-area` or `anchor()`. In browsers without anchor positioning, `inset: auto` overrides user-agent centering (`inset: 0; margin: auto`) while `position-area` is ignored. The popover sits at `(0, 0)` or overlaps its trigger.

Instead, gate `inset: auto` and `margin: 0` inside `@supports` for the feature used (e.g. `@supports (position-area: block-end)` or `@supports (top: anchor(bottom))`). Unsupported browsers keep default centered placement. Optionally provide a matching `@supports not (...)` layout (e.g. a fixed bottom sheet):

```css
@supports (position-area: block-end) {
  [popover].anchored-overlay {
    inset: auto;
    margin: 0;
    position-area: block-end span-inline-end;
    position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline;
  }
}

@supports not (position-area: block-end) {
  /* Optional: override default popover centering with a fixed bottom bar */
  [popover].anchored-overlay {
    position: fixed;
    inset: auto 0 0 0;
    width: auto;
    margin: 0;
  }
}
```

