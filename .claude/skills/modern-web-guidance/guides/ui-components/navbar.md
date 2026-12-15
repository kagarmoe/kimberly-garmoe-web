# Responsive Site Navigation

Build a site navigation bar with one semantic navigation tree at every size. It shows a native popover when links do not fit, inline navigation when they fit, and marks the current page.

This is site navigation, not an application menu. Links stay in `Tab` order; no `focusgroup`, `role="menubar"`, `role="menu"`, `role="menuitem"`, `aria-haspopup="menu"`, or arrow keys. For application command menus, see `menu` (via `npx -y modern-web-guidance@latest retrieve "menu"`); for menubars, `app-menus` (via `npx -y modern-web-guidance@latest retrieve "app-menus"`). For menu and chevron icons, see `icons` (via `npx -y modern-web-guidance@latest retrieve "icons"`).

For component-driven layouts, fluid sizing, and line wrapping, see `size-aware-styling` (via `npx -y modern-web-guidance@latest retrieve "size-aware-styling"`), `fluid-scaling` (via `npx -y modern-web-guidance@latest retrieve "fluid-scaling"`), and `improve-text-layout-and-legibility` (via `npx -y modern-web-guidance@latest retrieve "improve-text-layout-and-legibility"`).


## Core Markup

Use one `<nav>` landmark for narrow and wide layouts. Wrap it in a semantic `<header>` whose `is-wide` class selects the inline layout. Collapsed is the default, including without script.

```html
<header class="site-header">
  <div class="header-inner">
    <a class="site-logo" href="index.html">Acme</a>

    <nav class="site-nav" aria-label="Primary">
      <button
        class="menu-button"
        type="button"
        popovertarget="site-menu"
        popovertargetaction="toggle"
        aria-controls="site-menu"
      >
        <!-- Decorative menu icon: insert as described in the icons guide -->
        <span>Menu</span>
      </button>

      <ul id="site-menu" class="site-menu" popover="auto">
        <li><a href="index.html" aria-current="page">Home</a></li>
        <li><a href="about.html">About</a></li>
        <li class="nav-dropdown">
          <button
            class="dropdown-trigger"
            type="button"
            aria-expanded="false"
            aria-controls="services-menu"
            popovertarget="services-menu"
          >
            Services
          </button>
          <ul id="services-menu" class="dropdown-list">
            <li><a href="design.html">Design</a></li>
            <li><a href="development.html">Development</a></li>
          </ul>
        </li>
      </ul>
    </nav>
  </div>
</header>
```

The button controls the menu declaratively with `popovertarget` and `aria-controls`; `nav` stays the landmark while closed. The trigger icon is decorative; visible "Menu" text is the accessible name, so hide the icon from assistive technology. For icons, see `icons` (via `npx -y modern-web-guidance@latest retrieve "icons"`). For the popover control contract, see `declarative-dialog-popover-control` (via `npx -y modern-web-guidance@latest retrieve "declarative-dialog-popover-control"`). Use `popovertarget`; one toggle needs no invoker commands. Place each popover (menu list, submenu list) immediately after its trigger to avoid implicit `aria-details`.


## Narrow Layout: Popover Navigation

When collapsed, keep `popover="auto"` on the navigation list. Anchor the fixed popover to the menu button and limit its height so long navigation scrolls within the viewport.

There is no hard-coded breakpoint. Script collapses only when the inline row (brand, actions, all links) does not fit, so new links, translations, or larger text move the point. Script adds `is-wide` to the header when the row fits. Without script, the header stays collapsed.

```css
/* Keep the row's natural width measurable */
.header-inner > * {
  flex-shrink: 0;
  white-space: nowrap;
}

.site-header {
  .menu-button {
    anchor-name: --menu-button;
  }

  .site-menu {
    position: fixed;
    inset: auto;
    inset-block-start: anchor(--menu-button bottom);
    inset-inline-end: 1rem;
    inline-size: min(80dvw, 24rem);
    max-inline-size: calc(100dvw - 2rem);
    block-size: fit-content;
    max-block-size: calc(100dvh - 6rem);
    margin-block-start: 0.5rem;
    overflow: auto;
  }
}
```

The `anchor()` declaration places the menu below the button; see Fallbacks without Anchor Positioning. For collision-aware positioning near viewport edges, see `viewport-aware-dropdowns` (via `npx -y modern-web-guidance@latest retrieve "viewport-aware-dropdowns"`).


## Wide Layout: Inline Navigation

When the row fits, hide the collapsed trigger and reset the popover presentation so the list becomes inline navigation.

```css
.site-header.is-wide {
  .menu-button {
    display: none;
  }

  .site-menu {
    position: static;
    display: flex;
    align-items: center;
    gap: 0.25rem;
    inline-size: auto;
    max-inline-size: none;
    block-size: auto;
    max-block-size: none;
    overflow: visible;
    margin: 0;
    padding: 0;
    border: 0;
    background: transparent;
    box-shadow: none;
  }

  .site-menu::backdrop {
    display: none;
  }
}
```

CSS changes presentation; JavaScript chooses layout and syncs `popover`. To measure, show inline, compare `scrollWidth` with `clientWidth` on the header's inner row, toggle `is-wide`; use temporary `is-measuring` (`transition: none` on descendants), remove in `requestAnimationFrame` to prevent resize flicker. Keep `popover` only collapsed; removing it closes an open popover, so reopen with `showPopover()` if still collapsed. Run one function from `ResizeObserver`s on header and list to catch font/text changes, remeasuring inline always and collapsed only when header width grew (measuring inline on shrink thrashes layout). A collapsed menu that shrinks (e.g. shorter translation) stays collapsed until header grows. Do not infer layout from a hidden trigger.


## Nested Site Navigation

Use a `<button>` with `aria-expanded` and `aria-controls` as the nested navigation trigger, immediately followed by the submenu list. DO NOT use `<details>` and `<summary>`. `<summary>` should map to a `button` role, but browsers implement it inconsistently, so screen readers announce it inconsistently (e.g. "summary" or "disclosure triangle").

One list is an inline disclosure when narrow and a floating popover when wide. A top-layer popover cannot render in flow, so set `popover` only in wide layout, where `popovertarget` opens it. Leave `popover` off the submenu markup: without script it stays a nested list, matching narrow layout. In narrow layout, a click handler toggles `hidden` and `aria-expanded`. Hide the narrow submenu from script, not markup.

Sync layout state from the same function that handles the navigation list. Inline: set `popover="auto"` on the submenu, clear `hidden`, and let native `toggle` drive `aria-expanded`. Narrow: remove `popover`, set `hidden` from script, and let a click handler toggle `hidden` and `aria-expanded`:

```js
const wide = inner.scrollWidth <= inner.clientWidth; // measured with is-wide set
if (wide) submenu.setAttribute("popover", "auto");
else submenu.removeAttribute("popover");
submenu.hidden = !wide;
trigger.setAttribute("aria-expanded", "false");
```

> [!NOTE]
> Use `setAttribute()`/`removeAttribute()`, NOT the `popover` JS property. It can cause race conditions when popover uses a polyfill.

Do not add document-level click-outside, Escape, or focus-restoration handlers. Native popover provides them in wide layout; narrow disclosure needs only the click handler. Declarative `popovertarget` makes the button the submenu's implicit anchor, so wide-layout positioning uses `position-area` without `anchor-name` or `position-anchor`.

### Hover preview

In wide layout, open the submenu (`submenu.showPopover({ source: trigger })`) on `pointerenter` of parent `<li>` when `matchMedia("(hover: hover)").matches` and `event.pointerType !== "touch"`. Hide it on `pointerleave` if still hover-previewed. If clicked while previewing, clear the preview flag and call `event.preventDefault()` to pin it open. Do not open on keyboard focus; only `Enter` or `Space` toggles. Close it when focus moves outside the submenu's list item (`focusout` with non-null `relatedTarget` outside).

Position the wide submenu below its trigger with CSS Anchor Positioning (`position-area: block-end span-inline-end`, `position-try-fallbacks: flip-block, flip-inline`). For collision-aware placement, see `viewport-aware-dropdowns` (via `npx -y modern-web-guidance@latest retrieve "viewport-aware-dropdowns"`). Add a `::before` bridge across the margin gap (with `overflow: visible` on the popover) so pointer entry does not fire `pointerleave`. Set `height: auto` so Safari does not stretch the positioned popover to its placement area:

```css
.site-header.is-wide {
  .dropdown-list[popover] {
    position: absolute;
    position-area: block-end span-inline-end;
    position-try-fallbacks: flip-block, flip-inline;
    inset: auto;
    height: auto;
    inline-size: max-content;
    min-inline-size: 12rem;
    margin-block-start: 0.5rem;
    overflow: visible;
  }

  .dropdown-list::before {
    content: "";
    position: absolute;
    inset-inline: 0;
    inset-block-end: 100%;
    block-size: 0.5rem;
  }

  /* Also hides the list before script sets popover, so an open narrow disclosure cannot widen the measured row */
  .dropdown-list:not(:is(:popover-open, .\:popover-open)) {
    display: none;
  }

  .dropdown-list:is(:popover-open, .\:popover-open) {
    display: grid;
  }
}
```

## Indicating the Current Page

Use `aria-current="page"` for the current page. Set it at build time or with JavaScript, and style with `[aria-current="page"]`. Visual treatment is a design decision; do not assume a pseudo-element, border, or orientation. Do not use color alone (WCAG 1.4.1). Ensure the indicator has contrast of at least `3:1` with the background.

## Transitions and Accessibility

Animation is optional; add it if abrupt open/close feels wrong. Use `@starting-style`, include `display` and `overlay` in `transition`, and declare `transition-behavior: allow-discrete` after `transition` for both mobile menu and wide submenu. DO NOT put `allow-discrete` in the `transition` shorthand; older browsers ignore it. Animate only `opacity` and `translate`, respect `prefers-reduced-motion`. For the reusable pattern, see `animate-element-entry-exit` (via `npx -y modern-web-guidance@latest retrieve "animate-element-entry-exit"`).

### Optional: Narrow submenu slide-down

Optional. In narrow layout, the submenu is an inline list toggled with `hidden`. It opens instantly by default and works fully. To slide open and closed:

- Keep the `[hidden]` list rendered with `display: grid` and `block-size: 0`, then transition `block-size` to `auto` with `interpolate-size: allow-keywords` and `clip-path: inset(-6px)`. This clips the slide without cutting the focus ring. Do not use `overflow: clip`, which clips the ring. `6px` is an example; use at least outline width plus offset.
- Set `content-visibility: hidden` on the `[hidden]` list, include `content-visibility` in `transition`, and declare `transition-behavior: allow-discrete` after `transition` to keep content rendered until close finishes.
- Scope to collapsed layout and `prefers-reduced-motion: no-preference`. Outside it, `[hidden]` must stay `display: none`. In wide layout, the submenu is a popover and must not be clipped.
- For the technique, see `animate-to-intrinsic-sizes` (via `npx -y modern-web-guidance@latest retrieve "animate-to-intrinsic-sizes"`).

Use logical properties for sizing, spacing, and positioning. Use `dvw` and `dvh` for viewport-relative limits, provide visible `:focus-visible` indicators, and adapt custom borders and current-page indicators under `forced-colors: active`.


## Fallbacks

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

If you do not use a package manager, import from a CDN, e.g. `"https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js"`.

Polyfill caveats:
- Do NOT use the `popover` IDL attribute in code that may run before the polyfill fully loads. It is not mirrored, the polyfill will not detect the popover, and the property shadows the polyfill accessor permanently. Use `setAttribute()`/`removeAttribute()`.
- Styling caveat: The polyfill cannot define the real `:popover-open` pseudo-class; it applies a `.\:popover-open` class. MANDATORY: Combine both with `:is()` or `:where()`, or browsers without `:popover-open` discard the whole rule:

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

To prevent popovers showing before the polyfill loads, hide them with CSS:

```css
@supports not selector(:popover-open) {
  [popover]:not(.\:popover-open) {
    display: none;
  }
}
```

### Fallbacks & browser support for Anchor positioning

css.types.anchor: Newly available (Baseline 2026-01-13). Chrome 125 (May 2024), Edge 125 (May 2024), Firefox 147 (Jan 2026), Safari 26 (Sep 2025).

For the mobile menu, put an absolute fallback declaration before `anchor()`. Do not wrap this simple fallback in `@supports`: an unsupported `anchor()` declaration is discarded while the preceding declaration stays valid. Without Anchor Positioning, the menu still opens as a popover at a fixed offset from the viewport top.

```css
.site-header {
  .site-menu {
    /* Example-only offset: use roughly your header height. Browsers without anchor() keep this one. */
    inset-block-start: 4.75rem;
    inset-block-start: anchor(--menu-button bottom);
  }
}
```

Without Anchor Positioning, the wide submenu uses centered viewport placement and detaches from its trigger. Override it to `position: fixed; margin: 0` inside `@supports not (position-area: block-end)`. In its `toggle` handler, when `event.newState === "open" && !CSS.supports("position-area", "block-end")`, compute `top` and `left` from `trigger.getBoundingClientRect()` and `submenu.getBoundingClientRect()`, placing below the trigger, flipping above if `top + size.height > innerHeight`, and clamping `left` to `[0, innerWidth - size.width]`.

### Transitions

@starting-style: Newly available (Baseline 2024-08-06). Chrome 117 (Sep 2023), Edge 117 (Sep 2023), Firefox 129 (Aug 2024), Safari 17.5 (May 2024).

transition-behavior: Newly available (Baseline 2024-08-06). Chrome 117 (Sep 2023), Edge 117 (Sep 2023), Firefox 129 (Aug 2024), Safari 17.4 (Mar 2024).

interpolate-size: Limited availability. Chrome 129 (Sep 2024), Edge 129 (Sep 2024). Unsupported: Firefox, Safari.

content-visibility: Newly available (Baseline 2025-09-15). Chrome 108 (Nov 2022), Edge 108 (Dec 2022), Firefox 130 (Sep 2024), Safari 26 (Sep 2025).

Gate optional narrow submenu slide-down rules (which override `[hidden]` with `display: grid`) behind `@supports (interpolate-size: allow-keywords)`. Without it, browsers snap the list closed instead of sliding; with it, they keep native `[hidden]` behavior. Without `@starting-style` or `transition-behavior: allow-discrete`, optional popover entry/exit transitions open or close immediately.

Without script nothing adds `is-wide`; the header stays collapsed, the menu button opens the native popover, and the submenu is a nested list. Do not write a separate no-script layout or `no-js` class.