# Maximize content and reduce noise

Users come for content. Keep the page frame small, move it aside while users read, and show secondary content only on request.

## Implementation

### Don't block or interrupt the user

- DO NOT open newsletter modals, interstitials, or full-screen promos on load. Remove banners and unrelated content competing with main content where possible.
- For legally required notices (e.g., cookie consent), show a small non-modal bar well under 15% of viewport height with a visible text dismiss button like "Accept" or "Close".
- Match interruption to stakes: use a blocking dialog only for consequential actions (deleting an account, paying, editing personal data); use non-blocking messages otherwise.
- Don't move content while the user reads. Reserve space for images, ads, and embeds before load (e.g., via `width` and `height`). Don't insert content above the screen or open unrequested popovers.

### Keep persistent bars compact

Keep every fixed or sticky bar under 12% of viewport height in one row. Don't stack sticky bars (announcement, header, sub-navigation). Move extra items into a popover menu or drawer (see below).

### Hide persistent bars while the user scrolls down

Hide the top bar (site header or navigation) while scrolling down; show it when scrolling up. A scroll-state container query tracks direction in CSS with no script. Hide bottom bars like a tab bar the same way, sliding down instead of up.

```css
/* The root scroller remembers the direction of the most recent scroll. */
html {
  container-type: scroll-state;
}
.top-bar {
  position: sticky;
  top: 0;
  z-index: 1; /* Example value: keeps positioned content from painting over the bar. */
}
/* Scrolling down: move the bar out of view. transform doesn't change layout, so content doesn't jump.
   (scrollable: top) shows the bar at the very top, even after jumps such as the Home key, which don't update "scrolled". */
@container scroll-state((scrolled: bottom) and (scrollable: top)) {
  .top-bar {
    transform: translateY(-100%);
  }
}
/* Keep the bar visible while it contains keyboard focus. */
.top-bar:focus-within {
  transform: none;
}
/* Example value: at least the bar's height, so in-page link targets don't land under the bar. */
:target {
  scroll-margin-top: 4rem;
}
```

Alternatively, shrink the bar to under 80% of its height on scroll; see `shrinking-header-on-scroll` (via `npx -y modern-web-guidance@latest retrieve "shrinking-header-on-scroll"`).

### Put secondary UI in popovers and drawers

Use `popover` for menus, overflow actions, tooltips, hover cards, and onboarding tips instead of permanent toolbars or custom JS overlays. A `popovertarget` button toggles the popover on click, <kbd>Enter</kbd>, or <kbd>Space</kbd>. Default `popover="auto"` also closes it on <kbd>Esc</kbd> or outside click.

```html
<button popovertarget="more-links">More</button>
<!-- Rendered in the top layer, so no z-index management is needed. -->
<nav id="more-links" popover aria-label="More links">
  <a href="/about">About</a>
  <a href="/contact">Contact</a>
</nav>
```

- Popovers open at screen center by default. To place one next to its button, see `viewport-aware-dropdowns` (via `npx -y modern-web-guidance@latest retrieve "viewport-aware-dropdowns"`).
- Buttons can also open popovers with `commandfor` and `command="toggle-popover"`; see `declarative-dialog-popover-control` (via `npx -y modern-web-guidance@latest retrieve "declarative-dialog-popover-control"`).
- For larger option sets, use an off-canvas drawer: a `popover` panel pinned to one side and sliding over the page (see `navigation-drawer` (via `npx -y modern-web-guidance@latest retrieve "navigation-drawer"`) for swipe-to-close and animation). Show related rows as a horizontal carousel, not a long list.

### Collapse secondary content with `details`

Put long or rarely needed content (specs, FAQs, fine print) in `details`, which starts closed and works with keyboard and screen readers without JavaScript.

```html
<details>
  <summary>Shipping and returns</summary>
  <p>Free returns within 30 days.</p>
</details>
```

## Fallback strategies

### Scroll-state queries

Container scroll-state queries: Limited availability.
Supported by: Chrome 144 (Jan 2026) and Edge 144 (Jan 2026).
Unsupported in: Firefox and Safari.

Without scroll-state queries, the bar never hides but stays compact and usable. If your Baseline target includes those browsers, add a small script to hide it too. Browsers supporting other scroll-state queries but not `scrolled` also keep it visible.

```css
/* Don't hide the bar while it contains keyboard focus. */
.top-bar.is-hidden:not(:focus-within) {
  transform: translateY(-100%);
}
```

```js
// Runs only where scroll-state queries aren't supported. Run it after .top-bar is parsed (for example, in a module script).
if (!CSS.supports('container-type', 'scroll-state')) {
  const bar = document.querySelector('.top-bar');
  let lastY = scrollY;
  addEventListener('scroll', () => {
    // Clamp so rubber-band overscroll at the top or bottom doesn't flip the scroll direction.
    const y = Math.max(0, Math.min(scrollY, document.documentElement.scrollHeight - innerHeight));
    if (y === lastY) return;
    // Hide only after scrolling down past the bar's own height, so it doesn't flicker near the top.
    bar?.classList.toggle('is-hidden', y > lastY && y > bar.offsetHeight);
    lastY = y;
  }, { passive: true });
}
```

### Fallbacks & browser support for Popover

Popover: Newly available since 2025-01-27.
Supported by: Chrome 116 (Aug 2023), Edge 116 (Aug 2023), Firefox 125 (Apr 2024), Safari 17 (Sep 2023), and Safari iOS 18.3 (Jan 2025).

The Popover API is mostly progressive enhancement, but top-layer promotion, light-dismiss, and `popovertarget` invocation lack CSS-only equivalents. Older browsers need a polyfill or manual fallback.

Polyfill: For `popover` in older browsers, conditionally load [`@oddbird/popover-polyfill`](https://github.com/oddbird/popover-polyfill). MANDATORY: Detect support via the `popover` property on `HTMLElement.prototype`; load only without native support, never unconditionally.

With a bundler or import map:

```js
// MANDATORY: Feature detect 'popover' on HTMLElement.prototype.
if (!Object.hasOwn(HTMLElement.prototype, "popover")) {
  import("@oddbird/popover-polyfill");
}
```

Without a package manager, import from a CDN, e.g. `"https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js"`.

Caveats when using the polyfill:
- Do NOT use the `popover` IDL attribute in code that may run before the polyfill fully loads. It will not mirror as an attribute, the polyfill will not pick up the popover, and the property will shadow the polyfill accessor permanently. Use `setAttribute()`/`removeAttribute()` instead.
- Styling caveat: The polyfill can't define the real `:popover-open` pseudo-class; it applies a `.\:popover-open` class. MANDATORY: Combine both with `:is()` or `:where()`, or browsers without `:popover-open` discard the rule:

```css
[popover]:is(:popover-open, .\:popover-open) {
  display: block;
}
```

The polyfill patches `querySelector`, `querySelectorAll`, `matches`, and `closest` to match `.\:popover-open` for `:popover-open` queries, so don't list both.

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

### Invoker commands

Invoker commands: Newly available since 2025-12-12.
Supported by: Chrome 135 (Apr 2025), Edge 135 (Apr 2025), Firefox 144 (Oct 2025), and Safari 26.2 (Dec 2025).

Browsers without invoker commands ignore `commandfor`, so the button does nothing. Prefer `popovertarget`, which works wherever popovers do. With `commandfor`, dynamically import `invokers-polyfill` (via bundler or CDN) only when `'commandForElement' in HTMLButtonElement.prototype` is false.
