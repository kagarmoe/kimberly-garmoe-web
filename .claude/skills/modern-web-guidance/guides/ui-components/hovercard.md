# Build an interactive hovercard

Hovercard previews content interactively when user shows interest in link (hover or focus).

For plain-text, non-interactive tooltips rather than structured link previews, see `tooltip` (via `npx -y modern-web-guidance@latest retrieve "tooltip"`).

## 1. Triggering the hovercard

Use Interest Invokers API to trigger hovercard. It shows card on both hover and focus.

- Add `popover="hint"` to card container. Use `hint` to avoid closing unrelated open popover menus.
- Add `interestfor` to trigger link, pointing to card's `id`.

```html
<a href="/article" interestfor="article-preview">Article title</a>

<!-- The `id` must match the `interestfor` value on the trigger. -->
<div id="article-preview" popover="hint" class="hovercard">
  <h2>The buzz on hummingbirds</h2>
  <p class="byline">By Delphi Aguilar</p>
  <div>
    <img src="bird.jpg" alt="A vibrant hummingbird">
    <p>Brief summary of the article...</p>
  </div>
</div>
```

Do not add another link to content inside hovercard; it duplicates trigger link.

### Accessibility

`interestfor` wires hint popovers (`popover="hint"`) for assistive technology from target content. Plain hint (text and images only) becomes trigger's accessible description, or name if none. Rich hint (headings, links, or other interactive content) gets role `tooltip` or higher; while open, trigger gets `aria-expanded` and `aria-details`, and hint follows trigger in tab order so keyboard users reach it.

Browsers and screen readers do not yet expose this consistently. Add explicit ARIA too:

- Hint repeats trigger's accessible name (e.g. icon-only button with `aria-label="Bold"` and "Bold" tooltip): add nothing; identical description reads twice.
- Trigger has no visible label (e.g. icon-only button without `aria-label`): set `aria-labelledby` on trigger to hint, making hint its name.
- Trigger also opens hint on activation (a toggletip, or any button whose only job is hint: give it `popovertarget` with `popovertargetaction="show"`): set `role="tooltip"` on hint and `aria-expanded` on trigger, synced to popover's `toggle` event. Description read after "button" suggests more actions and muddles role. Expanded state shows content exists and whether it is open; pressing button delivers it. Put hint after trigger in DOM so reading keys reach it when open.
- Trigger does something else on activation (a link, or button with its own action): set `role="tooltip"` on hint and `aria-describedby` on trigger, never `aria-expanded`. Trigger announced "collapsed" suggests `Enter` expands it, but `Enter` navigates or acts. Hint must be content users can afford to miss: hovercard previews destination; tooltip on action button describes action.
- DO NOT attach activation-opened hint to control already using `aria-expanded` for something else (e.g. menu button). Give it its own trigger.
- DO NOT move focus into target when interest shows (no `autofocus`, no `focus()` in `interest` listener). Interest comes only from hover or focus; moving focus fails WCAG 3.2.1 (On Focus).

Some screen readers do not read descriptions during page navigation (NVDA skips them in browse mode by design). Description hint must carry only content users can afford to miss. Link previews and action-control tooltips qualify; put needed content in toggletip or inline.

Wire with short script, not hand-authored attributes, so markup stays declarative and same rules apply to every hint. Script must:

1. Run in every browser before `interestfor` polyfill, after DOM parsing. Expose function to call again for later content. Scan upfront: browse-mode screen reader users need attributes before interaction. Lazy `focus`/`interest` wiring and waiting for polyfill are too late; polyfill wires ARIA only on `load` and adds no `role="tooltip"` to plain hints.
2. For each `[interestfor]` trigger whose target has `popover="hint"`, normalize whitespace and compare hint text with trigger's accessible name (`aria-labelledby` targets, else `aria-label`, else text content including image `alt`, else `title`). Equal: do nothing. Otherwise set `role="tooltip"` on hint if it has no role.
3. If trigger has no name, point `aria-labelledby` at hint unless already set. Otherwise, if trigger also opens hint on activation (a `popovertarget` or `commandfor` naming hint), set `aria-expanded` to popover state (`:popover-open`) unless already set, and remember script-owned triggers. If not, point `aria-describedby` at hint unless already set.
4. Sync `aria-expanded` from popover's `toggle` event in every browser with one capturing `document` listener, updating each script-owned trigger with matching `interestfor`. `interestfor` polyfill does not sync `aria-expanded` on plain-text hints or toggletips opened via `popovertarget`.

Easy mistakes:

- `toggle` does not bubble. Bubbling `document` listener never fires; use capture (or one listener per popover).
- Sync `aria-expanded` from `toggle`, not `interest`/`loseinterest`. Popover is source of truth: `Escape`, light dismiss, or another invoker can close it; several triggers can share one hint.
- Hidden popover is valid `aria-describedby` or `aria-labelledby` target. Do not force it open or duplicate text to make it "visible".
- Do not add `aria-haspopup` or live region to any hint.
- Do not override author ARIA: existing `aria-describedby`, `aria-labelledby`, or `aria-expanded` on trigger wins.

> [!IMPORTANT]
> Use hovercards only for supplemental information (e.g. preview of information also available by clicking link), never information unavailable in any other way.

## 2. Positioning with Anchor Positioning

Position hovercard relative to its trigger with CSS Anchor Positioning. With `interestfor`, trigger becomes implicit anchor for popover.

```css
[popover].hovercard {
  /* Position the card below the trigger, aligned with its inline-start edge
     and spanning toward the inline-end, flipping if it overflows the viewport. */
  position-area: block-end span-inline-end;
  position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline;
}
```

## 3. Animating entry and exit

By default, keyboard and mouse users show and lose interest with half-second delay. This stops popover opening while tabbing or moving mouse, and closing while moving from trigger to popover. To adjust timing, use `interest-delay`.

```css
[interestfor]{
  /* Shorthand for interest-delay-start and interest-delay-end */
  interest-delay: 0.2s 0.1s;
}
```

If users move through multiple triggers quickly, set initial delay to `0s` when interest-triggered popover is open. To prevent `:has()` performance issues, select nearby container with few child nodes and target triggers directly.

```css
.container:has( > li > a:interest-source) [interestfor] {
  interest-delay-start: 0s;
}
```

Use `@starting-style` to define entry animation and `transition-behavior: allow-discrete` (with `display` and `overlay`) to animate exit from top layer. Gate transitions behind `@media (prefers-reduced-motion: no-preference)`. Declare `transition-behavior: allow-discrete` after `transition` as separate property, not inside `transition` shorthand, so older browsers do not ignore all of `transition`.

```css
[popover].hovercard {
  opacity: 0;
  transform-origin: top;
}

[popover].hovercard:popover-open {
  opacity: 1;
  transform: translateY(0) scale(1);
}

@starting-style {
  [popover].hovercard:popover-open {
    opacity: 0;
    transform: translateY(-10px) scale(0.95);
  }
}

/* MANDATORY: Respect user preference for reduced motion by selectively applying transitions. */
@media (prefers-reduced-motion: no-preference) {
  [popover].hovercard {
    transition:
      opacity,
      transform,
      display,
      overlay;
    transition-duration: 0.4s;
    /* Separate after transition so the shorthand doesn't reset it or fail in older browsers */
    transition-behavior: allow-discrete;
  }
}
```

## 4. OPTIONAL: Seamlessly morphing to the next page

You can use Cross-Document View Transitions to create seamless "morph" between hovercard and destination page. See `consistent-cross-document-transitions` (via `npx -y modern-web-guidance@latest retrieve "consistent-cross-document-transitions"`) for implementation guidance.

Matching `view-transition-name` values on hovercard elements and their next-page counterparts make browser animate them across navigation. Name multiple elements (e.g. titles, images, bylines) for complex, multi-element morph. Assign `view-transition-name` on open popover with `:popover-open` to avoid duplicate `view-transition-name`s or link-specific `view-transition-name`s.

```css
/* Opt-in to cross-document transitions on both pages */
@view-transition {
  navigation: auto;
}

/* Don't show transitions when loading this page */
::view-transition-group(*) {
  animation-duration: 0s;
}

/* Assign names ONLY when the popover is open to ensure only the correct elements are selected. */
[popover]:popover-open {
  view-transition-name: --hovercard;
  view-transition-class: morph;

  h2 {
    view-transition-name: --title;
    view-transition-class: morph;
  }

  img {
    view-transition-name: --image;
    view-transition-class: morph;
  }
}
```

MANDATORY: For stable transition without flicker, destination page must use `blocking="render"` and `<link rel="expect">` to wait for critical content parsing before rendering first frame.

```html
<!-- On the destination page: -->
<head>
  <!-- Block rendering until the hero image and title are parsed,
       ensuring the view transition snapshot is taken at the right time. -->
  <link rel="expect" href="#main-content" blocking="render">
</head>
<body>
  <main id="main-content">
    <h1>The buzz on hummingbirds</h1>
    <img src="bird.jpg" alt="A hummingbird in flight">
  </main>
</body>
```

```css
/* On the destination page: */
main {
  view-transition-name: --hovercard;
  view-transition-class: morph;
}
h1 {
  view-transition-name: --title;
  view-transition-class: morph;
}
img {
  view-transition-name: --image;
  view-transition-class: morph;
}

/* By default no transition */
::view-transition-group(*) {
  animation-duration: 0s;
}
/* Short transition for morphing elements */
::view-transition-group(.morph) {
  animation-duration: 0.4s;
}
/* Disable transition if no `old` view */
::view-transition-new(.morph):only-child {
  animation-duration: 0s;
}
```

## Fallback strategies

Trigger is standard `<a href="...">` link, so unsupported browsers still navigate on click if you treat hovercard as progressive enhancement. Where cross-browser support is required, conditionally load polyfills.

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

Polyfill patches `querySelector`, `querySelectorAll`, `matches`, and `closest` on documents and elements to match `.\:popover-open` when `:popover-open` is queried; no need to list both.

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

### Fallbacks & browser support for `popover="hint"`

Browser support for popover="hint": Limited availability.
Supported by: Chrome 151 (Jul 2026), Edge 151 (Jul 2026), and Firefox 153 (Jul 2026).
Unsupported in: Safari.

`@oddbird/popover-polyfill` package does not polyfill `popover="hint"` where `popover` is native (`auto` and `manual`). There, unrecognized `"hint"` defaults to `popover="manual"` (the HTML invalid value default). Hovercard opened by keyboard focus may stay open if second opens by pointer hover, unless invoker dismisses it on loss of interest.

### Fallbacks & browser support for Interest invokers

Browser support for Interest invokers: Limited availability.
Supported by: Chrome 149 (Jun 2026) and Edge 149 (Jun 2026).
Unsupported in: Firefox and Safari.

Conditionally polyfill interest invokers with `interestfor` polyfill package from NPM. Prefer bundling polyfill over CDN.

MANDATORY: Feature detect with `interestForElement` property on `HTMLButtonElement.prototype`. Load polyfill only when native support is missing.

```html
<script type="module">
  if (!("interestForElement" in HTMLButtonElement.prototype)) {
    // CDN link only used for example, prefer bundling.
    await import("https://unpkg.com/interestfor@latest");
  }
</script>
```

### CSS Polyfill Caveats

With polyfill, CSS API changes slightly because native pseudo-class and property support is absent:

- Pseudo-classes: polyfill cannot define real `:interest-source` and `:interest-target` pseudo-classes, so it applies `.interest-source` and `.interest-target` classes instead. MANDATORY: Combine them with `:is()` to support both native and polyfilled states.

```css
/* Styles to apply when the effect is being previewed */
:is(:interest-source, .interest-source) { /* ... */ }
:is(:interest-target, .interest-target) { /* ... */ }
```

- CSS Properties: For `interest-delay`, `interest-delay-start`, and `interest-delay-end`, polyfill requires CSS variables because it cannot read custom properties directly in all browsers.

```css
/* Adjust the start and end delay for interest invokers */
[interestfor] {
  --interest-delay-start: 0.2s;
  interest-delay-start: var(--interest-delay-start);
  --interest-delay-end: 0.1s;
  interest-delay-end: var(--interest-delay-end);
}
```

Set initial delay to `0s` when interest-triggered popover is already open and users may move through multiple triggers quickly.

```css
.container:has([interestfor]:is(:interest-source, .interest-source)) [interestfor] {
  --interest-delay-start: 0s;
}
```

### Fallbacks & browser support for Anchor positioning

Browser support for Anchor positioning: Limited availability.
Supported by: Chrome 157 (Nov 2026), Edge 157 (Nov 2026), and Safari 27 (Sep 2026).
Unsupported in: Firefox.

Without CSS Anchor Positioning, tethered elements such as `[popover]` overlays fall back to default user-agent placement (centered in viewport for popovers). If your use case needs spatial tethering, conditionally load polyfill or gate positioning rules with `@supports`.

#### Option 1: Polyfill (`@oddbird/css-anchor-positioning`)

When positioned element must stay spatially tethered to its trigger in unsupported browsers, conditionally load `@oddbird/css-anchor-positioning` package.

MANDATORY: Feature-detect support with `CSS.supports("anchor-name: --a")` (or `"anchorName" in CSSStyleDeclaration.prototype`). Load polyfill only when native support is missing. Do NOT load it unconditionally.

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

Polyfill caveats:
- No implicit anchors: polyfill does not support implicit anchor associations (such as those from `popovertarget`, `commandfor`, `interestfor`, or `showPopover({ source })`). You MUST set unique explicit `anchor-name` on each trigger and matching `position-anchor` on positioned element.
- No `position-area` with `position-try-fallbacks`: polyfill does not support `position-area` with `position-try-fallbacks`. For elements needing fallbacks with polyfill, position with `anchor()` functions on inset properties (`top`, `left`, `right`, `bottom`) with `inset: auto` instead of `position-area`.
- Do not wrap polyfilled rules in `@supports`: Browsers without native anchor positioning evaluate `@supports (position-area: ...)` and `@supports (anchor-name: --a)` to `false` and discard block before polyfill processes it.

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

If you do not ship polyfill, DO NOT set `inset: auto` or `margin: 0` unconditionally on `[popover]` element that relies on `position-area` or `anchor()`. Without anchor positioning, `inset: auto` overrides user-agent centering (`inset: 0; margin: auto`) while `position-area` is ignored, leaving popover stranded at `(0, 0)` or overlapping its trigger.

Instead, gate `inset: auto` and `margin: 0` inside `@supports` for specific positioning feature used (for example, `@supports (position-area: block-end)` or `@supports (top: anchor(bottom))`). Then unsupported browsers keep default centered popover placement, or provide matching `@supports not (...)` fallback layout (such as fixed bottom sheet):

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

### Fallbacks & browser support for Cross-document view transitions

Browser support for Cross-document view transitions: Limited availability.
Supported by: Chrome 126 (Jun 2024), Edge 126 (Jun 2024), and Safari 18.2 (Dec 2024).
Unsupported in: Firefox.

Cross-document view transitions are progressive enhancement. In browsers without `@view-transition { navigation: auto; }`, rule (with `blocking="render"` and `<link rel="expect">` on destination page) degrades gracefully. Clicking link performs standard page navigation without morph animation.
