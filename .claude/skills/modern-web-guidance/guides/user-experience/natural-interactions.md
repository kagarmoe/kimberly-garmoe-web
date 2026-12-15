# Implement natural interactions

Interfaces feel natural when every input responds immediately, motion behaves like a physical object, content follows the user's finger, and nothing depends on a mouse.

## Implementation

### Give every control hover, press, and focus feedback

```css
:where(button) {
  /* example durations */
  transition: box-shadow 150ms ease-out, scale 150ms ease-out;
}
button:hover { box-shadow: 0 2px 8px rgb(0 0 0 / 0.2); }
a:hover { text-decoration-thickness: 2px; }
button:active { scale: 0.97; } /* example value */

:where(a, button, input, select, textarea, summary, [tabindex]):focus-visible {
  outline: 2px solid CanvasText;
  outline-offset: 3px;
}
```

- Use `:focus-visible` so keyboard users see a clear focus ring, without showing it on mouse clicks.
- DO NOT remove focus outlines (`outline: none` or `outline: 0`) without an equally visible replacement with at least 3:1 contrast against the page (WCAG 1.4.11). `CanvasText` matches the page `color-scheme`, contrasting with default backgrounds in light/dark mode and forced colors. With a custom background, pick a ring color with 3:1 against it; `currentColor` fails when button text matches the page.
- Make each interaction state look different, including combinations: hover, press, pressing while hovering, keyboard focus. In the example, hover adds a shadow, press adds scale, focus adds an outline, so any combination shows each part.

### Open disclosures from their trigger

Popovers and dropdowns open from their trigger: scale from the touching corner, or slide from its side. Menus and hovercards have their own open motion; follow `menu` (via `npx -y modern-web-guidance@latest retrieve "menu"`) and `hovercard` (via `npx -y modern-web-guidance@latest retrieve "hovercard"`). For other popovers, place next to the trigger and align `transform-origin` with the touching corner. To flip dropdowns at viewport edges, see `viewport-aware-dropdowns` (via `npx -y modern-web-guidance@latest retrieve "viewport-aware-dropdowns"`).

```css
.dropdown {
  /* popovertarget makes the trigger the popover's anchor. */
  position-area: bottom span-right;
  inset: auto;
  margin: 0;
  /* The corner touching the trigger; change it whenever the placement changes. */
  transform-origin: top left;
}
/* example durations */
.dropdown:is(:popover-open, .\:popover-open) { animation: fade-in 150ms ease-out both; }
@media (prefers-reduced-motion: no-preference) {
  .dropdown:is(:popover-open, .\:popover-open) {
    /* optional example spring curve, written inline */
    animation: grow 300ms linear(0, 0.45 15%, 1.08 35%, 0.97 55%, 1.01 75%, 1) both, fade-in 150ms ease-out both;
  }
}
@keyframes grow { from { scale: 0.9; } }
@keyframes fade-in { from { opacity: 0; } }
```

- Keep animations on the compositor (`transform`, individual transform properties, `opacity`) and respect reduced motion; see `motion` (via `npx -y modern-web-guidance@latest retrieve "motion"`). This example animates opening only; for exits, see `animate-to-from-top-layer` (via `npx -y modern-web-guidance@latest retrieve "animate-to-from-top-layer"`).
- Trigger popovers declaratively with `<button popovertarget="dropdown-id">` (see `declarative-dialog-popover-control` via `npx -y modern-web-guidance@latest retrieve "declarative-dialog-popover-control"`) for native click, keyboard, and dismiss behavior without JavaScript.
- For a springy open, use a `linear()` curve that overshoots slightly before settling (an output value above 1); see `physics-based-easing` (via `npx -y modern-web-guidance@latest retrieve "physics-based-easing"`).

### Make horizontal scrollers swipeable

Horizontally scrollable rows (carousels, galleries, chip rows) should scroll natively and snap to items.

```css
.scroller {
  display: flex;
  gap: 1rem;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
}
.scroller > * {
  flex: 0 0 85%; /* example item width */
  scroll-snap-align: start;
}
```

- Native overflow scrolling gives swiping physics and momentum; snapping rests each swipe on an item, with no touch listeners.
- If no scroller item is focusable (link, button, etc.), make the scroller focusable and labeled (`<div class="scroller" role="region" aria-label="Featured items" tabindex="0">`). Keyboard users can reach it and scroll with arrow keys; focusable items already scroll into view on tab.
- To highlight the item that snaps into place, see `carousel-snap-highlights` (via `npx -y modern-web-guidance@latest retrieve "carousel-snap-highlights"`). To swipe a list item aside to reveal actions, see `swipe-to-reveal` (via `npx -y modern-web-guidance@latest retrieve "swipe-to-reveal"`). For side menus that close when swiped away, see `navigation-drawer` (via `npx -y modern-web-guidance@latest retrieve "navigation-drawer"`).
- For carousel controls such as previous and next buttons and scroll markers, see `carousel` (via `npx -y modern-web-guidance@latest retrieve "carousel"`).

### Add motion blur to large, fast movements (optional)

A subtle, temporary blur softens large, rapid translations (e.g. a full-screen sheet). `filter` does not run only on the compositor. Keep blur to large, brief movements, skip small controls or slow transitions, and guard it with a reduced-motion media query.

```css
@media (prefers-reduced-motion: no-preference) {
  .sheet.is-open { animation: sheet-in 300ms ease-out both; } /* example duration */
}
@keyframes sheet-in {
  from { translate: 0 100%; filter: blur(6px); } /* example blur radius */
}
```

### Make every action reachable without a mouse

- Use `<button>` for actions and `<a href>` for navigation. Both get keyboard focus and activate on <kbd>Enter</kbd>; buttons also activate on <kbd>Space</kbd>.
- Menus and dropdowns may open on hover, never only on hover: they also open on click, tap, and keyboard activation, stay open while the pointer moves onto them, and close with <kbd>Esc</kbd> (WCAG 2.1.1, 1.4.13).
- Controls or details revealed in place on hover, such as card actions, must also appear on keyboard focus and be visible by default on devices without hover:

```css
.card .actions {
  opacity: 0;

  .card:hover &,
  .card:focus-within & { opacity: 1; }

  @media (hover: none) { opacity: 1; }
}
```

For tooltips and previews triggered on hover, focus, or long-press, see `tooltip` (via `npx -y modern-web-guidance@latest retrieve "tooltip"`) and `interest-triggered-action-previews` (via `npx -y modern-web-guidance@latest retrieve "interest-triggered-action-previews"`).

## Fallback strategies

### Fallbacks & browser support for Popover

Baseline status for Popover: Newly available. It's been Baseline since 2025-01-27.
Supported by: Chrome 116 (Aug 2023), Edge 116 (Aug 2023), Firefox 125 (Apr 2024), Safari 17 (Sep 2023), and Safari iOS 18.3 (Jan 2025).

The Popover API is mostly **progressive enhancement**. Its defining behaviors (top-layer promotion, light-dismiss, `popovertarget` invocation) have no CSS-only equivalent. Older browsers need a polyfill or manual fallback.

**Polyfill:** For older browsers' `popover` attribute, conditionally load [`@oddbird/popover-polyfill`](https://github.com/oddbird/popover-polyfill). **MANDATORY:** Feature detect `popover` on `HTMLElement.prototype`; load it **only** without native support, never unconditionally.

With a bundler or import map:

```js
// MANDATORY: Feature detect 'popover' on HTMLElement.prototype.
if (!Object.hasOwn(HTMLElement.prototype, "popover")) {
  import("@oddbird/popover-polyfill");
}
```

Without a package manager, import from a CDN, e.g. `"https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js"`.

Caveats with the polyfill:
- Do NOT use the `popover` IDL attribute in code that may run before the polyfill loads: it is not mirrored as an attribute, the popover is not picked up, and the property shadows the polyfill accessor forever. Use `setAttribute()`/`removeAttribute()` instead.
- **Styling caveat:** The polyfill cannot define the real `:popover-open` pseudo-class, so it applies `.\:popover-open`. **MANDATORY:** Combine with `:is()` or `:where()`, or browsers without `:popover-open` discard the entire rule:

```css
[popover]:is(:popover-open, .\:popover-open) {
  display: block;
}
```

The polyfill patches `querySelector`, `querySelectorAll`, `matches`, and `closest` on documents and elements to match `.\:popover-open` when `:popover-open` is queried; do not list both.

```js
// Good:
const isOpen = element.matches(':popover-open');
// Bad:
const isOpen = element.matches(':popover-open, .\:popover-open');
```

To prevent popovers from showing before the polyfill loads, hide them with CSS:

```css
@supports not selector(:popover-open) {
  [popover]:not(.\:popover-open) {
    display: none;
  }
}
```

### Anchor positioning

Baseline status for the html.elements.button.popovertarget.implicit_anchor_reference capability: Newly available. It's been Baseline since 2026-01-13.
Supported by: Chrome 133 (Feb 2025), Edge 133 (Feb 2025), Firefox 147 (Jan 2026), and Safari 26 (Sep 2025).

Without support, `inset: auto` leaves the popover at the viewport top-left. When `CSS.supports('position-area: bottom')` is false, set `top` and `left` from the trigger `getBoundingClientRect()` in a `beforetoggle` listener.

### Linear easing

Baseline status for linear() easing: Widely available. It's been Baseline since 2023-12-11.
Supported by: Chrome 113 (May 2023), Edge 113 (May 2023), Firefox 112 (Apr 2023), and Safari 17.2 (Dec 2023).

Browsers without `linear()` drop its declaration. Precede it with a keyword declaration such as `ease-out`, as the fade-in above does. Write `linear()` inline, not via a custom property, or the earlier declaration is discarded too.
