# Build a toolbar

Toolbar groups related controls (formatting, alignment, view options) into one composite widget with single tab stop. Users `Tab` in once, move with arrow keys, and `Tab` out. Use it only for controls that act on something else (editor, preview, canvas). For site navigation, see `navbar` (via `npx -y modern-web-guidance@latest retrieve "navbar"`). For dropdown or context menu without persistent control row, see `menu` (via `npx -y modern-web-guidance@latest retrieve "menu"`).

## Structure and semantics

MANDATORY: Put `role="toolbar"` and `aria-label` on container. Wrap related controls in `role="group"` with their own `aria-label`. Divide groups with `role="separator"` and `aria-orientation="vertical"`. If wrapped separator would sit alone at row end, hide it with `opacity: 0`. Do not use `display: none` or `visibility: hidden`; both remove it from accessibility tree. Optionally add `aria-controls` pointing at controlled element, only when toolbar controls one element.

* Use real `<button type="button">` elements.
* Icon-only buttons need `aria-label`; tooltips do not replace it. Render decorative icons with `<svg aria-hidden="true">` and `currentColor`, or CSS `mask`, `background-color: currentColor`, and `forced-color-adjust: none` so forced-colors mode does not strip fill. For reusable CSS icon token system, see `icons` (via `npx -y modern-web-guidance@latest retrieve "icons"`).
* Toggle buttons (bold, italic) use `aria-pressed="true|false"`. Do not change their label when toggled.
* Mutually exclusive set (left/center/right) uses `aria-pressed` on each button; script keeps exactly one `true`.
* Action buttons (copy, undo, save) run once with no on/off state. DO NOT add `aria-pressed`. Mark it only on buttons that stay on or off.
* Disable with `aria-disabled="true"`, not `disabled`, so control stays focusable and reachable by arrow keys. Ignore clicks while set.

```html
<div role="toolbar" focusgroup="toolbar wrap" aria-label="Text formatting" aria-controls="preview">
  <div role="group" aria-label="Style">
    <button type="button" aria-pressed="false" aria-label="Bold" title="Bold"></button>
  </div>
  <span role="separator" aria-orientation="vertical"></span>
  <!-- Overflow trigger: the last item in the toolbar -->
  <button type="button" aria-label="More actions" aria-haspopup="menu" aria-expanded="false"
    popovertarget="more-menu" title="More actions"></button>
</div>
```

## Action buttons and feedback

Toggles show results through `aria-pressed`. Action has no state, so screen reader users get no confirmation unless provided. When result is not otherwise visible or announced (copy, save), write short message to live region outside toolbar. If action changes content already announced or focused, skip message.

```html
<!-- Always present in the DOM so the announcement is reliable; keep it outside the toolbar -->
<p role="status"></p>
```

```js
// Report the outcome, including failure; clipboard access can be denied
try {
  await navigator.clipboard.writeText(text);
  status.textContent = "Text copied";
} catch {
  status.textContent = "Copy failed";
}
```

## Keyboard navigation

MANDATORY: Only one item is in tab order at time. Put `focusgroup="toolbar wrap"` on `role="toolbar"` container. Browser provides roving tab stop, arrow-key movement across all groups (wrapping at ends, reversed in RTL), `Home`/`End`, and focus restoration after click. Do not add second roving-tabindex system. Where `focusgroup` is unsupported, install fallback in "Fallbacks" below.

## Vertical toolbar

Choose vertical when controls stack along side edge (tool palette, zoom controls beside canvas); otherwise use horizontal. Everything above applies except:

* Set `aria-orientation="vertical"` and `focusgroup="toolbar wrap block"` so `ArrowDown`/`ArrowUp` move between items.
* Lay items out in column (`flex-direction: column`, no wrapping).
* Separator between stacked items is horizontal. Use `aria-orientation="horizontal"` (the separator default), not `vertical`.
* Tooltips open beside button (`position-area: inline-end`), not below. See Tooltips below.

## Visible states

* Size each button at least 24×24 CSS px with `min-inline-size`/`min-block-size` (not `inline-size`/`block-size`) so content can grow target but never shrink it. Enlarge under `@media (pointer: coarse)`. `2.5rem` and `3rem` are examples.

* Keep clear `:focus-visible` outline with offset. Never remove it.
* Style toggled state from ARIA attribute (`[aria-pressed="true"]`), not separate class, so visual and accessible state cannot diverge.
* Show toggled state by changing button background. If contrast between button background and adjacent background is under 3:1 in each supported color scheme, add visual cue such as outline or inset shadow around background meeting 3:1. For more information, see `color` (via `npx -y modern-web-guidance@latest retrieve "color"`).
* Under `forced-colors: active`, use system colors (`ButtonText`, `Highlight`).
* Draw separators and tooltip boxes with border (a `transparent` one is fine), not `background` alone, which forced colors replaces with page color.
* Wrap hover styles in `@media (hover: hover)` and transitions in `@media (prefers-reduced-motion: no-preference)`.

## Tooltips for icon-only buttons

Give each icon-only button `title` as baseline tooltip. Only where interest invokers and anchor positioning are both supported, upgrade it to interest invoker with `popover="hint"`. This shows tooltip without closing open menu popover. Elsewhere native `title` tooltip stays.

MANDATORY: Position hint on axis toolbar does not stack along: `position-area: block-end` (fallback `flip-block`) for horizontal toolbar, `position-area: inline-end` (fallback `flip-inline`) for vertical one. Hint along stacking axis covers next control and swallows its click, because it stays open while pointer is over it.

```html
<button type="button" aria-label="Bold" title="Bold">…</button>
```

```js
// Upgrade title tooltips only when interest invokers and anchor positioning both work
if ("interestForElement" in HTMLButtonElement.prototype && CSS.supports("position-area", "block-end")) {
  document.querySelectorAll('[role="toolbar"] button[title]').forEach((b, i) => {
    const tip = Object.assign(document.createElement("div"), { id: `tip-${i}`, textContent: b.title });
    tip.popover = "hint";
    b.setAttribute("interestfor", tip.id);
    b.removeAttribute("title"); // avoid a second, native tooltip
    document.body.append(tip); // keep open hint nodes out of role="group" / role="toolbar"
  });
}
```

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

By default, keyboard and mouse users show and lose interest with half-second delay. This stops popover opening while tabbing or moving mouse, and closing while moving from trigger to popover. To adjust timing, use `interest-delay`.

```css
[interestfor]{
  /* Shorthand for interest-delay-start and interest-delay-end */
  interest-delay: 0.2s 0.1s;
}
```

If users move through multiple triggers quickly, set initial delay to `0s` when interest-triggered popover is already open. To prevent `:has()` performance issues, select nearby container with few child nodes and target triggers directly.

```css
.container:has( > li > a:interest-source) [interestfor] {
  interest-delay-start: 0s;
}
```

```css
[popover="hint"] {
  inset: auto;
  /* Anchor to the invoker; flip to the other side if there is no room */
  position-area: block-end;
  position-try-fallbacks: flip-block;
}
```

## Overflow menu for secondary actions (optional)

Two patterns fit toolbar into narrow space: overflow menu, better on desktop, or horizontally scrollable toolbar with no scrollbar and scroll hints, better on mobile. For scrolling use `overflow-x: auto; scrollbar-width: none; scroll-snap-type: x proximity`, and hint at hidden controls with edge fades (`mask-image`) or partly visible last item. Choose by input type (`@media (pointer: coarse)`) or container width.

Add trailing "More actions" menu when toolbar has secondary actions or must fit narrow containers. Skip it if every control is common and fits. If items must move into menu dynamically as space runs out, build that overflow behavior yourself.

* Make trigger last toolbar item (`aria-label="More actions"`, `aria-haspopup="menu"`, `aria-expanded="false"`, and `popovertarget` pointing at menu popover) with conventional three vertical dots icon (`⋮`). Open it only on activation. Never preview on focus while arrowing across toolbar.
* Anchor `popover` container to its trigger (`inset: auto; position-area: block-end span-inline-start; position-try-fallbacks: flip-block, flip-inline`). Nest `<div focusgroup="menu nomemory" aria-label="More actions">` inside. Add `role="menu"`, `role="menuitem"`, `tabindex="-1"`, and `ArrowDown`/`ArrowUp`/`Home`/`End` only when `'focusGroup' in HTMLElement.prototype` is false. Sync `aria-expanded` and focus first item on `toggle`. Close popover on `Tab` without trapping focus. Let `Space` on `role="menuitemcheckbox"` toggle `aria-checked` without closing. For nested submenus or radio groups, see `menu` (via `npx -y modern-web-guidance@latest retrieve "menu"`).
* Announce every menu activation result in toolbar live region, such as `"Strikethrough on"` or `"Formatting cleared"`. When closing returns focus to trigger, delay live-region write slightly (for example `500ms`) so focus-change announcement does not preempt it.

## Fallback strategies

### Fallbacks & browser support for `focusgroup`

Browser support for focusgroup: Limited availability.
Supported by: Chrome 150 (Jun 2026) and Edge 150 (Jul 2026).
Unsupported in: Firefox and Safari.

Keep `focusgroup` in markup. Only if `'focusGroup' in HTMLElement.prototype` is false, load roving-tabindex fallback. Never install it when native focusgroup is present. Fallback implements native behavior:

* Active item has `tabindex="0"`; others have `tabindex="-1"`. Initially first item is active.
* On `focusin`, move `tabindex="0"` to focused item so returning to toolbar (including after click) restores position.
* Horizontal toolbar: `ArrowRight`/`ArrowLeft` move to next/previous item across all groups and wrap at ends. In RTL, reverse directions. Do not wire `ArrowUp`/`ArrowDown`.
* Vertical toolbar: `ArrowDown`/`ArrowUp` move to next/previous item; `ArrowLeft`/`ArrowRight` do nothing.
* `Home`/`End` move to first/last item.
* Call `preventDefault()` only for keys toolbar handles so `Tab` keeps working.

```js
if (!('focusGroup' in HTMLElement.prototype)) {
  // items = every toolbar control across all groups, in DOM order
  items.forEach((b, i) => (b.tabIndex = i ? -1 : 0));
  bar.addEventListener("focusin", ({ target }) => {
    if (items.includes(target)) items.forEach((b) => (b.tabIndex = b === target ? 0 : -1));
  });
  // Read direction and orientation at event time so runtime changes are honored
  const vertical = bar.getAttribute("aria-orientation") === "vertical";
  // Only horizontal toolbars flip with direction: RTL does not flip Up/Down
  const rtl = getComputedStyle(bar).direction === "rtl";
  const steps = vertical
    ? { ArrowDown: 1, ArrowUp: -1 }
    : { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 };
  // keydown: look up steps[key] (or Home/End), move focus, preventDefault only for handled keys
}
```

### Fallbacks & browser support for Interest invokers

Browser support for Interest invokers: Limited availability.
Supported by: Chrome 149 (Jun 2026) and Edge 149 (Jun 2026).
Unsupported in: Firefox and Safari.

Do not load `interestfor` polyfill here. When native interest invokers or anchor positioning are missing, upgrade script is skipped and buttons keep their baseline `title` tooltip.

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

Popover polyfill does not add `popover="hint"`. Where `popover` exists without `hint`, two tooltips can stay open at once (for example one by focus and one by hover). Treat this as graceful degradation: upgrade runs only where interest invokers are supported; other browsers keep native `title` tooltip.

### Fallbacks & browser support for Clipboard API

Baseline status for api.Clipboard.writeText capability: Widely available. It's been Baseline since 2020-03-24.
Supported by: Chrome 66 (Apr 2018), Edge 79 (Jan 2020), Firefox 63 (Oct 2018), Safari 13.1 (Mar 2020), and Safari iOS 13.4 (Mar 2020).

Where Clipboard API is unavailable, `navigator.clipboard` is undefined and call throws, so `catch` branch in feedback snippet reports failure.

### Fallbacks & browser support for Anchor positioning

Baseline status for css.properties.position-area capability: Newly available. It's been Baseline since 2026-01-13.
Supported by: Chrome 129 (Sep 2024), Edge 129 (Sep 2024), Firefox 147 (Jan 2026), and Safari 26 (Sep 2025).

Without anchor positioning, UA places popover at viewport center. Tooltips need no fallback: `title` upgrade above is skipped without anchor positioning. For overflow menu, position it from script so it stays attached to its trigger. Keep CSS inside `@supports not (position-area: block-end)` so supporting browsers are unaffected.

```css
@supports not (position-area: block-end) {
  #more-menu {
    /* Viewport coordinates are set from script when the menu opens */
    position: fixed;
    inset: auto;
    margin: 0;
  }
}
```

```js
// Only needed without anchor positioning; place the menu below its trigger
// and flip above it when it would overflow the viewport.
menu.addEventListener("toggle", ({ newState }) => {
  if (newState !== "open" || CSS.supports("position-area", "block-end")) return;
  const t = more.getBoundingClientRect();
  const m = menu.getBoundingClientRect();
  const below = t.bottom + m.height <= innerHeight;
  menu.style.top = `${below ? t.bottom : t.top - m.height}px`;
  // Right-align with the trigger, clamped to the viewport
  menu.style.left = `${Math.max(0, Math.min(t.right - m.width, innerWidth - m.width))}px`;
});
```
