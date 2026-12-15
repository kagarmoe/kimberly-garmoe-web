# Copy button

Build button that copies text from another element (code block, inline value, read-only field) or current selection. Use Invoker Commands (`command` + `commandfor`), not per-button JS wiring, and write with Async Clipboard API.

## Implementation

### 1. Markup

```html
<!-- Custom commands MUST start with "--". commandfor is the id of the element whose text is copied. -->
<span class="copy"> <!-- positioning context for the bubble -->
  <!-- aria-label names the content being copied; several bare "Copy" buttons are indistinguishable to screen readers -->
  <button type="button" class="copy-button" command="--copy" commandfor="snippet" aria-label="Copy CSS code">
    <!-- Decorative icon, rendered however the codebase renders icons -->
    <span class="icon" aria-hidden="true"></span>
  </button>
  <!-- The confirmation bubble IS the live region. Keep it empty until a copy, and outside the button:
       a button's children are presentational, so a live region inside one is not reliably announced -->
  <span class="tip" role="status"></span>
</span>
<pre><code id="snippet">…</code></pre>
```

- Use `type="button"` so button never submits form.
- Size at least 24×24 CSS px with `min-inline-size`/`min-block-size` (not `inline-size`/`block-size`), so content can grow target but not shrink it.
- Name icon-only buttons with `aria-label`. Visible text is name; do not add different `aria-label`.
- Render icon as codebase does (see `icons` (via `npx -y modern-web-guidance@latest retrieve "icons"`)) and mark it decorative. Accessible name is `aria-label`, not icon.

### 2. Copying logic

Put copy logic in one function so native and fallback paths share it.

```js
let selectedText = ''; // set by the optional selection popover (step 3)

async function copy(button, target, command = '--copy') {
  // Form controls expose text via .value; innerText (unlike textContent) keeps rendered line breaks
  const text = command === '--copy-selection'
    ? selectedText
    : target.matches('input, textarea') ? target.value : target.innerText.trim();
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    report(button, true); // see Feedback below
  } catch {
    report(button, false); // clipboard access can be denied: show the failure too, not only announce it
  }
}

// `command` events do not bubble: listen in the capture phase on document.
// event.source is the clicked button; event.target is the commandfor element.
document.addEventListener('command', (event) => {
  if (event.command.startsWith('--copy')) copy(event.source, event.target, event.command);
}, true);
```

- One element for sighted and screen reader users: `report()` sets `data-copied` (or `data-failed`) on button and writes message into bubble, both visible feedback and live region. Both user groups get same message for both outcomes. Keep messages short ("Copied", "Copy failed").
- Show and hide bubble with `opacity`, not `display: none` or `visibility: hidden`, which remove it from accessibility tree so text is not announced.
- Clean up: after short timeout, remove state attributes and clear bubble text so no stale "Copied" remains in browse mode.
- Not color alone: swap icon (copy to check) on success and use bubble text for both outcomes.
- Repeat clicks: clear pending timeout and restart animation instead of stacking timers. DO NOT disable button while showing feedback: copying is idempotent, and disabling drops keyboard focus, announces misleading unavailable state, and blocks retry after failure.
- Reduced motion: under `prefers-reduced-motion: reduce`, replace icon and bubble animations with opacity fade.

```js
const timers = new WeakMap();

function report(button, ok) {
  const tip = button.nextElementSibling; // the role="status" bubble
  clearTimeout(timers.get(button));
  button.removeAttribute('data-copied');
  button.removeAttribute('data-failed');
  const message = ok ? 'Copied' : 'Copy failed';
  tip.textContent = '';
  void button.offsetWidth; // restart the CSS animation
  button.setAttribute(ok ? 'data-copied' : 'data-failed', '');
  requestAnimationFrame(() => (tip.textContent = message));
  timers.set(button, setTimeout(() => { // 2000ms is an example value
    button.removeAttribute('data-copied');
    button.removeAttribute('data-failed');
    tip.textContent = '';
  }, 2000));
}
```

### 3. Copy the current selection (optional)

Add this only for long prose where users want floating button on selection. Skip it for code blocks, inline values, and fields.

- Use `popover="manual"` element (not light-dismissed, so selection survives) containing button with `command="--copy-selection" commandfor="<container id>"`.
- Show it on `selectionchange` (debounced; wait for `pointerup` while dragging) only when selection is non-collapsed and inside container. Triple-click ends at start of next element, so do not require end node inside: clip range end to container and accept when clipped text equals selected text. Copy and position from clipped range with `getBoundingClientRect()`: centered on inline axis, above selection on block axis, so it never covers selected text. Enable only when `matchMedia('(pointer: fine)').matches`; touch browsers already offer Copy in their native selection menu, which this would duplicate and collide with.
- Assign selected text to `selectedText` when showing; `copy()` reads that saved string for `--copy-selection`; button interaction can collapse live selection.
- Call `preventDefault()` on popover's `pointerdown` to keep selection. This stops button taking focus, so `:focus-within` cannot signal press. Set flag on `pointerdown`; while set, do not hide even if selection collapses (some touch browsers clear it anyway). Clear flag and re-check when copy feedback ends (and on `pointercancel`). Otherwise hide on `Escape`, and when selection collapses unless keyboard focus is inside popover (re-check when focus leaves).
- DO NOT hide popover when copy feedback timeout ends: keyboard focus is on its button; hiding drops focus to page, and next `Tab` starts from top. If `Escape` hides it while focus is inside, first move focus to container: set `tabindex="-1"` just before move and remove it on `blur`. Do not leave it in markup; focusable container makes `Tab` skip copy button in Firefox after text click.

### 4. Repeated copyable elements (optional)

When page repeats copyable elements (code blocks, list rows, token or ID cells), visible button on each adds noise. Hide button until hover, reveal it for keyboard users too, and never make it hover-only.

```css
/* Touch devices (no hover): the button stays visible, so keep it in flow where it cannot cover content */
.copyable { display: flex; align-items: start; gap: .5rem; }
.copyable .copy { flex: none; order: 1; }

/* Only hide where hover exists; the overlay is then revealed on demand */
@media (hover: hover) {
  .copyable { display: block; position: relative; }
  .copyable .copy { position: absolute; inset-block-start: .5rem; inset-inline-end: .5rem; } /* .copy is the bubble's positioning context, so move it, not the button */
  .copyable .copy-button { opacity: 0; transition: opacity .15s; }
  .copyable:hover .copy-button,
  .copyable:focus-within .copy-button,
  .copyable .copy-button:focus-visible,
  .copyable .copy-button[data-copied],
  .copyable .copy-button[data-failed] { opacity: 1; }
}
```

- Hide with `opacity` only. `display: none` and `visibility: hidden` remove button from tab order, so keyboard users could never reach it.
- Reveal on container `:focus-within` and `:hover`, so button shows when focus is on it or focusable content in block (e.g. scrollable `<pre tabindex="0">`).
- Keep it visible on `(hover: none)` devices, where no hover reveals it. Lay it out in flow beside content so it never covers it.
- Keep it visible while feedback shows (`data-copied` / `data-failed`) so state does not vanish when pointer leaves.
- Keep 24×24 px minimum size and accessible name; hidden-by-opacity button is still announced.
- DO NOT add `aria-hidden`, `inert` or `hidden` to "hide" button, and do not toggle them on hover. Screen reader users (VoiceOver included) must reach it without hover; focus moving onto it (including screen reader cursor moving focus) makes it visible.
- Add `padding-inline-end` on `<pre>` so button clears code at rest. On horizontally scrolling `<pre>`, padding is reached only at scroll range end, so long lines pass under button while scrolling. Give button mostly opaque background and visible border so it stays legible over code, rather than permanent margin narrowing code on small screens.

## Fallbacks and browser support

### Invoker Commands

Baseline status for Invoker commands: Newly available. It's been Baseline since 2025-12-12.
Supported by: Chrome 135 (Apr 2025), Edge 135 (Apr 2025), Firefox 144 (Oct 2025), and Safari 26.2 (Dec 2025).

Without Invoker Commands, keep same markup and add click listener calling `copy()`. This is short, robust fallback:

```js
// Detect on the interface, not an instance
if (!('CommandEvent' in window)) {
  // Resolve the target from commandfor, as the browser does for command events
  document.addEventListener('click', (event) => {
    // Respect handlers that already canceled the button's activation.
    if (event.defaultPrevented) return;
    const button = event.target.closest('button[command^="--copy"]');
    if (!button) return;
    const target = document.getElementById(button.getAttribute('commandfor'));
    if (target) copy(button, target, button.getAttribute('command')); // a missing target would throw inside copy()
  });
}
```

Register only one path so click never copies twice.

### Async Clipboard

Baseline status for api.Clipboard.writeText capability: Widely available. It's been Baseline since 2020-03-24.
Supported by: Chrome 66 (Apr 2018), Edge 79 (Jan 2020), Firefox 63 (Oct 2018), Safari 13.1 (Mar 2020), and Safari iOS 13.4 (Mar 2020).

`navigator.clipboard` exists only in secure contexts (`https:` or `localhost`), and writes reject when permission is denied. `copy()` covers both: missing `navigator.clipboard` throws inside `try`, so failure message shows and announces. Serve over HTTPS; that is real fix.

As last resort, when you cannot control host protocol (e.g. embedded component on third-party sites), fall back to deprecated `document.execCommand('copy')` so copying still works. It must run synchronously inside user's click handler; use it only when `navigator.clipboard` is missing or write rejects:

```js
function legacyCopy(text) {
  const previousFocus = document.activeElement;
  const field = Object.assign(document.createElement('textarea'), { value: text });
  field.setAttribute('readonly', '');
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
  document.body.append(field);
  field.select();
  try {
    return document.execCommand('copy');
  } finally {
    field.remove();
    // Selecting the temporary field can move focus; restore it even if copying fails.
    previousFocus?.focus({ preventScroll: true });
  }
}

// In copy(), replace the plain write with:
try {
  await navigator.clipboard.writeText(text);
} catch {
  if (!legacyCopy(text)) throw new Error('Copy failed'); // reaches the existing failure path
}
```

Only optional selection button (step 3) uses Popover.

### Fallbacks & browser support for Popover

Baseline status for Popover: Newly available. It's been Baseline since 2025-01-27.
Supported by: Chrome 116 (Aug 2023), Edge 116 (Aug 2023), Firefox 125 (Apr 2024), Safari 17 (Sep 2023), and Safari iOS 18.3 (Jan 2025).

Popover API is mostly progressive enhancement, but top-layer promotion, light-dismiss, and `popovertarget` invocation have no CSS-only equivalent. Older browsers need polyfill or manual fallback if you prefer not to ship one.

Polyfill: For `popover` in older browsers, conditionally load [`@oddbird/popover-polyfill`](https://github.com/oddbird/popover-polyfill). MANDATORY: Feature detect `popover` property on `HTMLElement.prototype`; load polyfill only when native support is missing. Do NOT load it unconditionally.

With bundler or import map:

```js
// MANDATORY: Feature detect 'popover' on HTMLElement.prototype.
if (!Object.hasOwn(HTMLElement.prototype, "popover")) {
  import("@oddbird/popover-polyfill");
}
```

If not using package manager, import from CDN, e.g. `"https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js"`.

Caveats when using polyfill:
- Do NOT use `popover` IDL attribute in code that may run before polyfill fully loads. It will not mirror as attribute, popover will not be picked up, and property shadows polyfill accessor forever. Use `setAttribute()`/`removeAttribute()` instead.
- Styling caveat: polyfill cannot define real `:popover-open` pseudo-class, so it applies `.\:popover-open` class. MANDATORY: Combine both with `:is()` or `:where()`, or browsers lacking `:popover-open` discard whole rule:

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

To stop popovers showing before polyfill loads, hide them with CSS:

```css
@supports not selector(:popover-open) {
  [popover]:not(.\:popover-open) {
    display: none;
  }
}
```

### Repeated announcements (VoiceOver)

VoiceOver skips message identical to previous one from same region, even if emptied between. Track last message in variable (not by reading bubble, which is cleared); on repeat, append no-break space (`\u00A0`) to differ. It is not read aloud. One page-wide value is simplest to track: message from another button's bubble gets space too, harmless. Do not use `ariaNotify()` for this.

```js
let lastMessage = '';

// In report(), replace `const message` with `let message`, then:
if (message === lastMessage) message += '\u00A0'; // differs from the last one, so it is announced
lastMessage = message;
```
