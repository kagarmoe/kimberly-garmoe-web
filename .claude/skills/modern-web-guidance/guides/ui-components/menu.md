# Build a popup menu

This guide covers one popup menu: a list of commands or links users move through with arrow keys. Trigger can be a button ("Actions" or overflow button), item in another menu (submenu), or nothing visible (context menu).

Several triggers on one page are independent menus unless you build a bar. Each is its own `Tab` stop; nothing links them. A row acting as one widget (File, Edit, View: one `Tab` stop, `ArrowLeft`/`ArrowRight` between them, hover switching) is an application menu bar. Build each menu as described here. Then see `app-menus` (via `npx -y modern-web-guidance@latest retrieve "app-menus"`) for what links them.

## Commands, links, and what makes a menu

Two independent choices apply below.

* **Element, per item.** Use `<button type="button">` for a command. Use `<a href>` for a destination that opens in a new tab, copies as URL, and works without script. Mix them freely: two links and six commands, or one command and six links, changes nothing below.
* **Interaction model, per menu.** Arrow keys, `Home`/`End`, and `Esc` make it a menu: add focusgroup, let it infer `menuitem` on every item (button or link), and style it as a menu (trigger with dropdown indicator, or continuous bar for application menu bar). A short link list users `Tab` through is navigation: no focusgroup, no `role="menu"`, `role="menuitem"`, or `aria-haspopup="menu"`. Keep popover, `Esc`, and focus restoration. For navigation, see `navbar` (via `npx -y modern-web-guidance@latest retrieve "navbar"`).

Content never decides roles. A "Products" dropdown of links can be a menu; an "Account" dropdown of commands cannot be navigation.

Use menu pattern only for a composite widget with one tab stop and arrow-key navigation. Use `<div focusgroup="menu nomemory">`, not HTML `<menu>`. Do not add `role="menu"` or `role="menuitem"` in shared markup: native focusgroup infers them; explicit roles block inference. Add them only in unsupported-browser fallback below. `nomemory` makes reopening start at first item. Focusgroup moves focus; script handles activation, submenu preview, and focus restoration.

## Open and position the menu

Make each trigger a command invoker with `commandfor` and `command="toggle-popover"`. Browser toggles popover on click, Enter, and Space, and keeps trigger in its popover light-dismiss group, so clicking it when open closes it. Do not use `popovertarget` or `popovertargetaction`; use `commandfor`.

Place each popover immediately after its trigger. Browsers add implicit `aria-details` only when popover is not next sibling. This placement avoids it without extra attributes.

A menu without trigger button opens from script with `showPopover({ source })`. `source` sets implicit anchor: pass element menu belongs to, such as right-clicked card or focused element for keyboard shortcut. To open at a point (pointer position, or caret for `@`-mention picker), anchor positioning still needs element. Use placeholder: empty, zero-size `position: fixed` element directly before menu, moved to point with `left` and `top` on each open, passed as `source`. Zero-size anchor puts menu corner at point, as native context menu does; flip fallbacks below still apply. Name menu with `aria-label`, not `aria-labelledby`. Everything else applies unchanged; read placeholder for "trigger" in positioning. For right-click or long-press opening, see `context-menu` (via `npx -y modern-web-guidance@latest retrieve "context-menu"`).

```html
<!-- Command invoker: the browser toggles the popover on click, Enter, and Space -->
<button id="actions-trigger" class="trigger" type="button" aria-haspopup="menu" aria-expanded="false"
  commandfor="actions-menu" command="toggle-popover">
  Actions
</button>
<!-- Immediately after its trigger, so browsers add no implicit aria-details -->
<div id="actions-menu" popover="auto">
  <!-- Nested, not on the popover: Chromium otherwise drops focusgroup keyboard behavior -->
  <div focusgroup="menu nomemory" aria-labelledby="actions-trigger">
    <button type="button">Duplicate</button>
    <button type="button">Rename</button>
    <button id="export-trigger" type="button" aria-haspopup="menu" aria-expanded="false"
      commandfor="export-menu" command="toggle-popover">
      Export <span aria-hidden="true">›</span>
    </button>
    <!-- Submenu: popover="auto" directly after its trigger, inside the parent focusgroup -->
    <div id="export-menu" popover="auto">
      <div focusgroup="menu nomemory" aria-labelledby="export-trigger">
        <button type="button">PDF</button>
        <button type="button">Plain Text</button>
      </div>
    </div>
  </div>
</div>
```

Name each menu with `aria-labelledby` pointing at trigger. Keep decorative submenu indicators in CSS, or add `aria-hidden="true"`. Give triggers with `aria-expanded="true"` visible active style so users know which menu is open. Outside menu bar, style each trigger as standalone button: it is its own `Tab` stop, and styling must show that. Anything linking triggers (`role="menubar"`, arrow keys between them, preview on focus) belongs to application menu bar.

### Position the menu with CSS Anchor Positioning

Use CSS anchor positioning, not JavaScript coordinates. `command="toggle-popover"` and `showPopover({ source: trigger })` set implicit anchor; omit per-menu `anchor-name` and `position-anchor` rules. Menu behavior must not depend on anchor positioning.

```css
/* Top-level menus sit below their trigger, flipping when they would overflow. The implicit anchor comes from the invoker or source. */
[popover]:has(> [focusgroup~="menu"]) {
  position-area: block-end span-inline-end;
  position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline;
  inset: auto;
}

/* A popover directly inside a menu is a submenu: beside its parent item, flipping when it would overflow. */
[focusgroup~="menu"] > [popover] {
  position-area: inline-end span-block-end;
  position-try-fallbacks: flip-inline, flip-block, --below;
}

/* Last resort for narrow viewports: directly below the trigger, indented, so the submenu never
   covers its trigger. */
@position-try --below {
  position-area: block-end span-inline-end;
  margin-inline-start: 1rem;
  /* Fit the area: the submenu's minimum width must not stop this fallback from fitting. */
  min-inline-size: 0;
  max-inline-size: calc(100% - 1rem);
}
```

Keep `--below` last so it applies only when neither side fits. It opens under trigger, so on narrow screens it covers sibling items below trigger: the accepted trade-off for staying next to trigger. Let submenu shrink to area (`min-inline-size: 0`, `max-inline-size` minus indent). Browser skips fallback that does not fit; if none fit, it keeps base placement, so a submenu a few pixels too wide silently covers its trigger.

For flip fallbacks on plain popover, see `viewport-aware-dropdowns` (via `npx -y modern-web-guidance@latest retrieve "viewport-aware-dropdowns"`). That guide positions button group, not menu; for menus, submenu placement and `--below` fallback above take precedence.

### Animate open and close

Optional. Use under 150 ms, `opacity` and small `translate` only, same for submenus, inside `@media (prefers-reduced-motion: no-preference)`. Focus moves on `toggle`, so transition never delays keyboard users.

```css
@media (prefers-reduced-motion: no-preference) {
  /* Closing: this rule is in effect once :popover-open is removed. */
  [popover]:has(> [focusgroup~="menu"]) {
    opacity: 0;
    translate: 0 -.25rem;
    transition: opacity, translate, display, overlay;
    transition-duration: .15s;
    /* Separate after transition so the shorthand doesn't reset it or fail in older browsers */
    transition-behavior: allow-discrete;
  }
  /* Opening: faster. */
  [popover]:has(> [focusgroup~="menu"]):popover-open {
    opacity: 1;
    translate: 0 0;
    transition-duration: .1s;
    @starting-style { opacity: 0; translate: 0 -.25rem; }
  }
}
```

`@starting-style` is not repeat of `[popover]`: closed popover is `display: none`, transitions do not run from unrendered state, so it supplies before-values for open. Without it, open snaps and only close animates. `display` and `overlay` with `transition-behavior: allow-discrete` (separate after `transition` so older browsers do not ignore `transition`) keep popover rendered in top layer until close transition ends.

## Keyboard and focus

Do not add second roving-tabindex system inside focusgroup. Script covers only what invokers and focusgroup do not:

* **Trigger is ordinary button.** `Tab` reaches it like any button; focus does not open menu. `Enter`, `Space`, and click toggle natively, so script must not intercept these keys.
* **Keyboard open enters menu.** Opening with `Enter` or `Space` focuses first enabled item. `ArrowDown` on trigger opens menu if closed and focuses first item either way, so arrow keys work after pointer open too.
* **Pointer click on closed trigger.** Opens natively. Focus stays on trigger; no item focused. Only keyboard opens enter menu.
* **Pointer click on open trigger.** Closes natively; does not enter menu.
  * **Known difference on submenu triggers.** Pointer click on submenu trigger also toggles natively, so it can close submenu hover already previewed, or open one not yet shown. Native menus only open it, never close it. Harmless, so guide accepts it.
* **Pointer over item.** Focuses it without ring, so hover and focus are one item.
* **Within menu.** `ArrowUp` and `ArrowDown` move between enabled items. `Home` and `End` move to first and last enabled item; script handles these.
* **Submenu preview.** Focusing submenu trigger by arrow key or pointer (which focuses it after short delay) shows its submenu and sets `aria-expanded="true"`. Focus stays on trigger; no submenu item focused. Moving to sibling item closes preview.
* **Enter or Space on previewed submenu trigger.** Closes preview and keeps focus on trigger. Native `toggle-popover` handles this.
* **ArrowRight on submenu trigger.** Opens submenu if needed and focuses first item.
* **ArrowLeft or Escape in submenu.** Closes only that submenu and restores focus to trigger. Parent menu stays open.
* **Escape in top-level menu.** Closes it and restores focus to trigger.
* **Enter or Space on command.** Activates it and closes all open menus. Do not close menu when action uses `menuitemradio` or `menuitemcheckbox` and is additive (interacting adds to pre-selected options, e.g. adding selected users to review), or when selection changes only display, not information elsewhere (e.g. theme picker). Keep menu open, update control state (visually and semantically), and let people continue without reopening.
* **Tab.** Leaves menu system. Do not trap focus or step through every command. Closing must not leave focus inside hidden content.
* **No trigger button.** Menu opened from script focuses first item on keyboard open; on close restores focus to element that had it before open.

`command` fires before `toggle-popover` opens menu, so focus cannot move there. Move focus in `toggle`. HTML restores focus only for first `popover="auto"` in stack, so nested levels must restore focus to trigger explicitly.

## Implementing the interaction

Implement these behaviors for your markup. Arrow, `Home`/`End`, wrap-around, and `Tab`-to-exit handling is ordinary `keydown` code. A few easy-to-miss parts are grouped below by input type.

### Keyboard and focus handling

1. **One open path.** Keyboard opening calls `trigger.click()`, so invoker `toggle-popover` is only open path. Mark menu so `toggle` handler enters it only on keyboard opens. On pointer open, `toggle` focuses trigger without ring instead, because `pointerdown` prevented focus and arrow keys must still work.
2. **Submenu preview on focus.** Focusing submenu trigger calls `showPopover({ source: trigger })` so submenu anchors to it. Ignore focus returning from inside trigger own submenu (after `Escape`), or from another window (flag on window `blur`, cleared a tick after window `focus`). Hide previewed submenu on `blur` unless focus moved into it. Top-level triggers get no preview: focusing does nothing.
3. **Move focus in `toggle`, not `command`.** `command` fires before menu opens.
4. **Restore focus to submenu triggers yourself.** HTML returns focus to trigger when closing root menu, not submenus. Focus trigger before `hidePopover()`.
5. **Don't override `focusVisible`.** UA determines focus visibility from user input. Do not duplicate or override expected behavior.
6. **Close one level at a time.** Call `stopPropagation()` on `Escape` and `ArrowLeft` in submenu, or parent listener closes it too.

### Pointer handling

1. **Pointer click toggles.** Clicking closed trigger opens it natively and never enters menu; only keyboard opens enter it. Do not intercept click.
2. **Hover follows focus.** Style `:hover` and `:focus-visible` separately. On `pointermove` over item, call `focus()`. Browsers will not match `:focus-visible` on mouse focus changes, but will on keyboard-initiated changes. Pointer focus on submenu trigger runs same preview as keyboard focus, after short delay so pointer crossing item does not flash submenu.
3. **Safe triangle.** Static CSS bridge is too narrow: works only when pointer starts near parent edge. Let CSS draw triangle from where pointer left trigger; use script only to place it:
   * Run only when `matchMedia('(hover: hover)').matches`; irrelevant to touch and keyboard.
   * Start on `pointerleave` of submenu trigger whose submenu is open, at event position. Skip `--below` submenu, which has no side edge.
   * Set `--pointer-x` and `--pointer-y` (pointer, in px relative to submenu box) on submenu, and `data-bridge` to switch bridge on. CSS derives pointer side from sign of `--pointer-x`, and submenu near-edge corners from percentages of pseudo-element own box.
   * Pointer moves over bridge target submenu, so listen there. Keep bridge while pointer moves toward submenu. Remove attribute about 300 ms after it rests, when it moves away horizontally, reaches submenu item, or submenu closes. Fixed 300 ms from leave is too short for unhurried diagonal; bridge ignoring reversal makes change of mind wait.
   * CSS gives submenu `::before` clipped to triangle from that point to near-edge corners, with few px slack around point (`--bridge-slack` below) so pointer position is inside shape, not on edge. Apex does not follow pointer: apex at pointer turns every move into direction test, and first step off straight line closes submenu. It sits over sibling items on pointer path, so they never receive hover that would close submenu. `clip-path` also limits hit testing, so rest of parent menu stays interactive.
   * Submenu needs `overflow: visible` (popover clips by default). Pseudo-element extends `100vw`/`100vh` past it on every side, so shape points offset by that, and `100%` of its box is submenu plus twice that.
   * Follow-up: curved path (`shape()` curve commands) follows real pointer arcs better than straight triangle.

```css
[focusgroup~="menu"] > [popover] {
  overflow: visible;

  &[data-bridge]::before {
    content: "";
    position: absolute;
    inset: -100vh -100vw; /* Room for the triangle. In this box the submenu runs from 100vw/100vh to 100% - 100vw/100vh. */
    --bridge-slack: 5px; /* The apex moves away from the submenu by this much and is twice this tall. */
    --bridge-side: sign(var(--pointer-x)); /* -1: pointer left of the submenu, 1: right. */
    --bridge-edge: calc(50% + var(--bridge-side) * (50% - 100vw)); /* The submenu's near edge. */
    --bridge-apex: calc(100vw + var(--pointer-x) + var(--bridge-side) * var(--bridge-slack));
    clip-path: polygon(
      var(--bridge-apex) calc(100vh + var(--pointer-y) - var(--bridge-slack)),
      var(--bridge-edge) 100vh,
      var(--bridge-edge) calc(100% - 100vh),
      var(--bridge-apex) calc(100vh + var(--pointer-y) + var(--bridge-slack))
    );
  }
}
```

```js
const canHover = matchMedia('(hover: hover)');

// Call on pointerleave of a submenu trigger, with its submenu.
function startBridge(submenu, event) {
  if (!canHover.matches || !submenu.matches(':popover-open')) return;
  const rect = submenu.getBoundingClientRect();
  const left = event.clientX < rect.left;
  if (!left && event.clientX <= rect.right) return; // --below: no side edge.
  submenu.style.setProperty('--pointer-x', `${event.clientX - rect.left}px`);
  submenu.style.setProperty('--pointer-y', `${event.clientY - rect.top}px`);
  submenu.dataset.bridge = '';
  let timer;
  let lastX = event.clientX;
  const stop = () => {
    clearTimeout(timer);
    submenu.removeEventListener('pointermove', extend);
    submenu.removeAttribute('data-bridge');
  };
  const extend = ({ target, clientX }) => {
    // Reached an item, or turned away from the submenu.
    if (target !== submenu || (left ? clientX < lastX : clientX > lastX)) return stop();
    lastX = clientX;
    clearTimeout(timer);
    timer = setTimeout(stop, 300);
  };
  timer = setTimeout(stop, 300);
  submenu.addEventListener('pointermove', extend);
  submenu.addEventListener('toggle', stop, { once: true });
}
```

Hover follows focus (item 2) needs one guard. Move leaving trigger was hit-tested before bridge existed, so target is sibling under pointer. Skip focus when `document.elementFromPoint(event.clientX, event.clientY)` is outside item; later moves hit bridge, whose target is submenu, not item.

Also:

* **Outside focus.** Close every open menu when focus lands outside menu system (a `document` `focusin` listener).
* **Command activation.** Announce it, then hide root menu and restore focus to trigger, without ring if activation came from pointer. For checkable items (`menuitemcheckbox`, `menuitemradio`), wait about 300 ms before closing so changed check mark is visible. Style closed trigger as active only on `:focus-visible`; otherwise restored (ringless) focus leaves it highlighted after pointer selection.
* **`aria-expanded`.** Set it only in `toggle` listener. It covers preview and open states; trigger `aria-expanded` stays `"true"` while menu previewed or open.
* **Helpers.** Fallbacks below assume helpers for your markup: `triggers` (all `[commandfor]` buttons), `menuFor(trigger)`, `isOpen(menu)`, `enterOnOpen` (a `WeakSet` of menus to enter once open), and `pointerTrigger` (trigger last pressed by pointer).

### Submenus

* Use `popover="auto"` for submenus, placed after submenu trigger inside parent `focusgroup`. Never `popover="manual"`.
* Nesting lets browser keep parent open, close sibling submenus, close child submenus when root menu closes, and handle outside-click light dismiss.
* Submenu trigger keeps `aria-haspopup="menu"` and `aria-expanded`; `toggle` listener keeps `aria-expanded` in sync.
* Keyboard script handles nested `Escape` and `ArrowLeft` as described above.
* Submenu trigger never also runs command: one control cannot both activate and open, and `Enter` cannot mean both. Put default action as first submenu item, or add separate command item beside trigger. If combined control forced, document it as accessibility tradeoff.

### Separators and checkable items

* Separate item groups with `<hr aria-hidden="true">` inside focusgroup: native `separator`, not focusable, skipped by focusgroup and fallback. Never styled `<div>`. `aria-hidden="true"` prevents disruption of screen reader item numbering, helping people understand how many actionable menu items exist.
* Boolean option is `<button type="button">` with `aria-checked` and explicit `role="menuitemcheckbox"`. Focusgroup does not infer these roles, so this is one place shared markup sets item role.
* One of a set is `<button type="button">` with `role="menuitemradio"` and `aria-checked`, inside `role="group"` with `aria-label`, in same focusgroup.
* Script toggles `aria-checked`.
* `Enter` on checkbox toggles and closes menu; `Space` toggles and stays open (APG). Radios close on either key.
* Render check mark from `[aria-checked="true"]::before`, not separate icon element (see CSS below).

### Not covered here

* **Activation feedback.** Native menus flash chosen item before closing. If wanted, show ~100 ms visual confirm before `hidePopover()`; do not delay focus restoration or announcement.
* **Typeahead.** Focusgroup has none. If needed, on printable `keydown` match current-level enabled item labels and focus next match after current item, wrapping. Do not intercept `Space`.

## Verify before finishing

An instruction cannot guarantee behavior, so test result. Open page and check each item with real keyboard and mouse. Fix and re-test failures:

* **Keyboard.** `Tab` lands on trigger without opening menu; `ArrowDown` opens and enters; `Escape` closes one level and returns focus to trigger; `Tab` closes every menu.
* **Pointer open.** Clicking trigger opens menu with focus on trigger and no ring; `ArrowDown` then enters; clicking again closes it.
* **Pointer command.** Clicking command closes every menu and shows no focus ring on trigger.
* **Submenu.** Moving diagonally from middle of submenu trigger to submenu item keeps it open; moving to unrelated sibling closes it.
* **Narrow screen.** At 375 px no submenu covers its own trigger.
* **Check marks.** Checked items show check mark.
* **No leftovers.** No console errors, and no `popovertarget`, `popovertargetaction`, or `aria-details` on triggers.

## Align menu item content

When row has icon, label, and shortcut or submenu indicator, reserve fixed-size leading slot for icon or check mark and push trailing content to inline end. Icons have known size, so fixed slot keeps labels aligned with or without icon. Do not use `subgrid` for rows: extra inline child (e.g. badge) becomes own grid item and breaks layout. Hide shortcut text from assistive technology when it only repeats a key already operating item.

```css
[focusgroup~="menu"] {
  --menu-icon-size: 1.25rem;
}

/* Target items only. A closed submenu popover inside the focusgroup must keep display: none. */
[focusgroup~="menu"] > button,
[focusgroup~="menu"] > [role="group"] > button {
  display: flex;
  align-items: center;
  gap: .5rem;
}

/* The leading slot holds the icon or check mark. */
[focusgroup~="menu"] button::before {
  content: "";
  flex: none;
  inline-size: var(--menu-icon-size);
}

/* Check mark for checked items. This selector must be at least as specific as the base
   ::before rule above, or the empty content wins and the check mark never shows. */
/* ARIA conveys the state to screen readers, so provide an empty text alternative for this checkmark to prevent duplicated state announcements */
[focusgroup~="menu"] button[aria-checked="true"]::before {
  content: "" / "";
}

/* Shortcut or submenu indicator at the inline end. */
[focusgroup~="menu"] .hint {
  margin-inline-start: auto;
}
```

Put trailing indicator or shortcut in `<span class="hint" aria-hidden="true">` inside button; submenu trigger already announces its popup.

## Fallback strategies

### Fallbacks & browser support for focusgroup

Browser support for focusgroup: Limited availability.
Supported by: Chrome 150 (Jun 2026) and Edge 150 (Jul 2026).
Unsupported in: Firefox and Safari.

Keep `focusgroup="menu nomemory"` in markup. If `'focusGroup' in HTMLElement.prototype` is false, install Up, Down, Home, and End, set `role="menu"` on each menu container, and `role="menuitem"` on buttons with no role. Leave checkable items, `<hr>`, and `role="group"` alone. Never install it when native focusgroup exists. Submenu preview, open, and close are author script either way.

```js
if (!('focusGroup' in HTMLElement.prototype)) {
  document.querySelectorAll('[focusgroup~="menu"]').forEach(group => {
    group.setAttribute('role', 'menu');
    group.querySelectorAll('button:not([role])').forEach(item => {
      item.setAttribute('role', 'menuitem');
    });
    group.addEventListener('keydown', event => {
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
      // Own items only: a nested submenu has its own focusgroup, a role="group" wrapper does not.
      const items = [...group.querySelectorAll('button')]
        .filter(item => item.closest('[focusgroup]') === group)
        .filter(item => !item.disabled && item.getAttribute('aria-disabled') !== 'true');
      const current = items.indexOf(document.activeElement);
      if (current < 0) return;
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 :
        (current + (event.key === 'ArrowUp' ? -1 : 1) + items.length) % items.length;
      event.preventDefault();
      event.stopImmediatePropagation();
      items[next].focus({ preventScroll: true });
    }, true);
  });
}
```

### Fallbacks & browser support for Popover

Baseline status for Popover: Newly available. It's been Baseline since 2025-01-27.
Supported by: Chrome 116 (Aug 2023), Edge 116 (Aug 2023), Firefox 125 (Apr 2024), Safari 17 (Sep 2023), and Safari iOS 18.3 (Jan 2025).

Popover API is mostly **progressive enhancement**, but its defining behaviors — top-layer promotion, light-dismiss, and `popovertarget` invocation — have no CSS-only equivalent. Older browsers need polyfill, or manual fallback if you prefer not to ship one.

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

Popover polyfill cannot fully emulate top-layer behavior. Avoid making menus containing block for submenus, which can happen with `translate` opening transition. Wrap properties creating containing block (`filter`, `translate`, `scale`, `transform`, etc.) in `@supports selector(:popover-open)`.

```css
[popover]:has(> [focusgroup~="menu"]){
  @supports selector(:popover-open){
    translate: 0 -.25rem;
  }
}
```

### Fallbacks & browser support for Anchor positioning

Baseline status for the css.properties.position-area capability: Newly available. It's been Baseline since 2026-01-13.
Supported by: Chrome 129 (Sep 2024), Edge 129 (Sep 2024), Firefox 147 (Jan 2026), and Safari 26 (Sep 2025).

Without CSS Anchor Positioning, popover falls back to UA centered viewport placement. Never ship that for menu: it detaches menu from trigger, and centered submenu covers parent. Gate anchored rules behind `@supports (position-area: block-end)` and position menu from script when it fails:

* Place menu below trigger (top level) or beside it (submenu), flipping to other side and clamping to viewport on overflow.
* Run this in `toggle` handler when menu opens, and apply result as `left` and `top` on menu. Use `position: fixed` with `inset: auto` and `margin: 0` so coordinates are viewport-relative.
* Keep overrides inside `@supports not (position-area: block-end)`, so browsers with anchor positioning are unaffected.

Baseline status for ToggleEvent source: Newly available. It's been Baseline since 2026-05-11.
Supported by: Chrome 140 (Sep 2025), Edge 140 (Sep 2025), Firefox 145 (Nov 2025), and Safari 26.5 (May 2026).

If targeting earlier implementations where `showPopover({ source })` does not establish implicit anchor (no `source` on `ToggleEvent.prototype`), give each trigger unique `anchor-name` and each menu matching `position-anchor` from script, not per-menu CSS rules.

### Fallbacks & browser support for Invoker commands

Baseline status for Invoker commands: Newly available. It's been Baseline since 2025-12-12.
Supported by: Chrome 135 (Apr 2025), Edge 135 (Apr 2025), Firefox 144 (Oct 2025), and Safari 26.2 (Dec 2025).

Without invokers, `command="toggle-popover"` does nothing. Use `popovertarget` instead, which has longer support and is supported by popover polyfill.

* Mark menu in `enterOnOpen` unless click came from pressed trigger (`pointerTrigger`), so only keyboard opens enter menu.
* `Enter` and `Space` still work because they generate click on buttons.

### Fallbacks & browser support for `:has()`

Baseline status for :has(): Widely available. It's been Baseline since 2023-12-19.
Supported by: Chrome 105 (Sep 2022), Edge 105 (Sep 2022), Firefox 121 (Dec 2023), and Safari 15.4 (Mar 2022).

If targeting browsers without `:has()`, add class to each menu popover instead of selecting `[popover]:has(> [focusgroup~="menu"])`.

### Fallbacks & browser support for `sign()`

Baseline status for abs() and sign(): Newly available. It's been Baseline since 2025-06-26.
Supported by: Chrome 138 (Jun 2025), Edge 138 (Jun 2025), Firefox 118 (Sep 2023), and Safari 15.4 (Mar 2022).

If Baseline target lacks `sign()`, skip `--bridge-side` and pick edge and apex nudge with `clamp()`: large multiplier pushes `--pointer-x` past either bound, so result is one end or other.

```css
@supports not (width: calc(sign(1px) * 1px)) {
  [data-bridge]::before {
    --bridge-edge: clamp(100vw, 50% + var(--pointer-x) * 1e6, 100% - 100vw);
    --bridge-apex: calc(100vw + var(--pointer-x) + clamp(-1 * var(--bridge-slack), var(--pointer-x) * 1e6, var(--bridge-slack)));
  }
}
```
