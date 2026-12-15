# Creating Toast Notifications

Toast notifications are transient status messages. Unlike menus, they must not close on page interaction. Use popover="manual": no "light-dismiss", and multiple notifications can coexist.

## When to use

Use toasts for non-critical, supplemental information about an interaction result or event (e.g. email arrived), such as confirming a successful form submission. For urgent information, use inline banners, dialogs, or modal dialogs, which show information more clearly. Use toasts sparingly: accessibility needs complex considerations, so some companies use those alternatives instead.

## Implementation guidelines

Prefer persistent toasts until dismissed. Exception: frequent, low-importance events where persistence friction outweighs value. Then evaluate whether toasts help UX; sometimes none is better. If a pattern dismisses toasts after a short time, pause dismissal while focus is on a control in the toast.

* **MANDATORY:** Use popover="manual" so notification stays visible until explicitly closed or timed out by script.
* **MANDATORY:** Ensure toast information is identifiable by other means, so if it disappears after short time, people can still identify it.
* **DO** use a container to stack multiple toasts. Top Layer popovers ignore parent z-index, so position them individually or in a common layout group.
* **DO** add toasts to the same page container consistently, so assistive technology users can locate them.
* **DO** make the container a named region for easy screen reader identification. For example: `<div role="region" aria-label="Notifications"></div>`.
* **DO** use `ariaNotify()` to announce displayed toast content so screen reader users know toasts are present
* **DO** announce only toast visible text in `ariaNotify()`, not control names. If actions are available (aside from close control), append "Actions available" to announcement.
* **DO** provide explicit "Close" button in toast using popovertargetaction="hide".
* **DO** make toast dismiss button keyboard-focusable, without automatically stealing focus when toast appears, so keyboard users can reach toast region and dismiss notifications.
* **DO** manage focus when user manually dismisses focused toast: move focus to next remaining toast in stack, or if none remain, return focus to user prior location or control that triggered toast.
* **DO** declare `transition-behavior: allow-discrete` as a separate property after `transition` (not inside the `transition` shorthand) to animate entry and exit from Top Layer without older browsers ignoring the `transition` declaration.
* **DO** provide non-animated version with `prefers-reduced-motion` media query
* **DO** ensure toasts scale and stay visible when resizing text to 200% per WCAG 1.4.4 Resize Text (Level AA)
* **DO** ensure toast content stays visible when adjusting CSS text styling and spacing per 1.4.12 Text Spacing (Level AA)
* **DO** ensure toast content stays visible or accessible at 320 by 256 CSS pixels per 1.4.10 Reflow (Level AA)

* **DON'T** surface toasts where focus redirection may occur simultaneously; it can cancel announcements.
* **DON'T** use toasts in modal dialogs. Outside content is inert to assistive technologies, and a separate toast is hard to locate.
* **DON'T** surface toasts in the background while a modal dialog is open; suppress them until it closes.
* **DON'T** include toast controls for actions not already permanently available outside toasts. Use them sparingly, only as shortcut for available UI actions.

## Optional: Usability & accessibility improvements

* **Surface previous toasts**: Provide access to past toast messages. Helps people who forget a toast or worry after dismissing one.
* **Customize toast notifications**: Let people choose which toasts appear, keeping information relevant and reducing distraction.
* **Use an alternative way to communicate toasts are present**: Communicate visible toasts in multiple ways, such as a brief, disable-able sound effect. This helps screen magnification users who may miss toasts.

## Fallback strategies

### Fallbacks & browser support for Popover

Baseline status for Popover: Newly available. It's been Baseline since 2025-01-27.
Supported by: Chrome 116 (Aug 2023), Edge 116 (Aug 2023), Firefox 125 (Apr 2024), Safari 17 (Sep 2023), and Safari iOS 18.3 (Jan 2025).

Popover API is mostly **progressive enhancement**, but top-layer promotion, light-dismiss, and `popovertarget` invocation have no CSS-only equivalent. Older browsers need the polyfill, or a manual fallback.

**Polyfill:** To support `popover` in older browsers, conditionally load [`@oddbird/popover-polyfill`](https://github.com/oddbird/popover-polyfill). **MANDATORY:** Feature detect `popover` property on `HTMLElement.prototype`, and load polyfill **only** when native support is missing. Do NOT load it unconditionally.

With bundler or import map:

```js
// MANDATORY: Feature detect 'popover' on HTMLElement.prototype.
if (!Object.hasOwn(HTMLElement.prototype, "popover")) {
  import("@oddbird/popover-polyfill");
}
```

If not using package manager, import from CDN, e.g. `"https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js"`.

Caveats when using polyfill:
- Do NOT use `popover` IDL attribute for code that may run before polyfill fully loads. It is not mirrored as attribute, polyfill will not pick up popover, and property shadows accessor polyfill adds forever. Use `setAttribute()`/`removeAttribute()`.
- **Styling caveat:** Polyfill cannot define real `:popover-open` pseudo-class, so it applies `.\:popover-open` class. **MANDATORY:** Combine both with `:is()` or `:where()`, otherwise browsers lacking `:popover-open` discard entire rule:

```css
[popover]:is(:popover-open, .\:popover-open) {
  display: block;
}
```

Polyfill patches `querySelector`, `querySelectorAll`, `matches`, and `closest` on documents and elements to match `.\:popover-open` when `:popover-open` is queried, so do not list both.

```js
// Good:
const isOpen = element.matches(':popover-open');
// Bad:
const isOpen = element.matches(':popover-open, .\:popover-open');
```

To prevent popovers showing before polyfill loads, hide them with CSS:

```css
@supports not selector(:popover-open) {
  [popover]:not(.\:popover-open) {
    display: none;
  }
}
```

### Fallbacks & browser support for ariaNotify()

Baseline status for ariaNotify(): Newly available. It's been Baseline since 2026-09-14.
Supported by: Chrome 141 (Sep 2025), Edge 141 (Oct 2025), Firefox 150 (Apr 2026), and Safari 27 (Sep 2026).

Use ARIA live region. Ensure container is present in page on load, then add messages to it when relevant.

```html
<!-- Pre-populated hidden live region container -->
<div id="notification" aria-live="assertive"></div>
```

This content stays in the DOM and screen readers can read it after announcement. When the region has content, add text immediately before the container to give context when people read the page.

```html
<p class="inclusively-hidden">Screen reader announcements</p>
<!-- Pre-populated hidden live region container -->
<div id="notification" aria-live="assertive">
  Dynamic announcement injected into the existing container.
</div>
```

### Fallbacks & browser support for Anchor positioning

Browser support for Anchor positioning: Limited availability.
Supported by: Chrome 157 (Nov 2026), Edge 157 (Nov 2026), and Safari 27 (Sep 2026).
Unsupported in: Firefox.

Without CSS Anchor Positioning, tethered elements such as `[popover]` overlays use default user-agent placement (centered for popovers). If your use case needs spatial tethering, conditionally load the polyfill or gate positioning rules with `@supports`.

#### Option 1: Polyfill (`@oddbird/css-anchor-positioning`)

When positioned element must stay spatially tethered to trigger in unsupported browsers, conditionally load `@oddbird/css-anchor-positioning`.

**MANDATORY:** Feature-detect support via `CSS.supports("anchor-name: --a")` (or `"anchorName" in CSSStyleDeclaration.prototype`), and load polyfill **only** when native support is missing. Do NOT load it unconditionally.

With bundler or import map:

```js
// MANDATORY: Feature-detect anchor positioning support before loading the polyfill.
if (!CSS.supports("anchor-name: --a")) {
  import("@oddbird/css-anchor-positioning");
}
```

Without bundler, import from CDN inside `<script type="module">`:

```html
<!-- MANDATORY: Conditionally install the anchor positioning polyfill -->
<script type="module">
  if (!CSS.supports("anchor-name: --a")) {
    import("https://unpkg.com/@oddbird/css-anchor-positioning");
  }
</script>
```

**Polyfill caveats:**
- **No implicit anchors:** Polyfill does not support implicit anchor associations (such as those created by `popovertarget`, `commandfor`, `interestfor`, or `showPopover({ source })`). You **MUST** set unique explicit `anchor-name` on each trigger and matching `position-anchor` on positioned element.
- **No `position-area` with `position-try-fallbacks`:** Polyfill does not support `position-area` with `position-try-fallbacks`. For elements needing fallbacks, position with `anchor()` functions on inset properties (`top`, `left`, `right`, `bottom`) with `inset: auto`, not `position-area`.
- **Do not wrap polyfilled rules in `@supports`:** Browsers without native anchor positioning evaluate `@supports (position-area: ...)` and `@supports (anchor-name: --a)` to `false` and discard block before polyfill can process it.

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

If you do not ship polyfill, **DO NOT** set `inset: auto` or `margin: 0` unconditionally on `[popover]` relying on `position-area` or `anchor()`. In browsers without anchor positioning, `inset: auto` overrides user-agent centering (`inset: 0; margin: auto`) while `position-area` is ignored, leaving popover at `(0, 0)` or overlapping trigger.

Instead, gate `inset: auto` and `margin: 0` inside `@supports` for the feature used (e.g. `@supports (position-area: block-end)` or `@supports (top: anchor(bottom))`), so unsupported browsers keep centered placement. Alternatively, provide a matching `@supports not (...)` fallback layout (such as a fixed bottom sheet):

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

#### sibling-index()

* **Guidance:** If sibling-index() is unsupported, use `+` operator to add margin manually, i.e. `popover + popover { margin-top: 1rem }`

#### transition-behavior

* **Guidance:** If transition-behavior is unsupported, use JavaScript to add animation via classes as toast element transitions in and out.
