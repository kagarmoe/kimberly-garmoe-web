# Build an application menu bar

An application menu bar (File, Edit, View, Help) is a row of menus acting as one widget. It has one `Tab` stop. `ArrowLeft` and `ArrowRight` move between menus. Focusing a menu title shows its menu. When a menu is open, pointing at another title switches to it. Use it for an application command bar.

Do not use it for site navigation (a short link list users `Tab` through) or a few unrelated menu buttons in a toolbar or page header. Those are standalone menus: each trigger is its own `Tab` stop, looks like a separate button, and lacks this bar behavior.

Each menu in the bar is a complete popup menu: invoker-triggered popover, nested focusgroup, submenus, separators, checkable items, positioning, pointer handling, and fallbacks. Build them as described in `menu` (via `npx -y modern-web-guidance@latest retrieve "menu"`). 

## Structure

* Put `role="menubar"` and an `aria-label` on the container of top-level triggers, never on a popover. Each top-level trigger is a direct child of the menubar, immediately followed by its popover.
* Give each trigger an accessible name describing its purpose and a `role="menuitem"` attribute.
* Style the bar as one continuous strip with no gaps or borders between triggers. Separate buttons signal one `Tab` stop each; a continuous bar signals one widget.
* Give the trigger with `aria-expanded="true"` a visible active style so users see which menu is open or previewed.

```html
<div role="menubar" aria-label="Document commands">
  <!-- Only the active trigger is tabbable; the script moves tabindex with ArrowLeft and ArrowRight. -->
  <button id="file-trigger" type="button" aria-haspopup="menu" aria-expanded="false"
    commandfor="file-menu" command="toggle-popover" role="menuitem">File</button>
  <div id="file-menu" popover="auto">
    <div focusgroup="menu nomemory" aria-labelledby="file-trigger">
      <!-- Items and submenus as in the menu guide -->
    </div>
  </div>

  <button id="edit-trigger" type="button" aria-haspopup="menu" aria-expanded="false"
    commandfor="edit-menu" command="toggle-popover" tabindex="-1">Edit</button>
  <div id="edit-menu" popover="auto">
    <div focusgroup="menu nomemory" aria-labelledby="edit-trigger">
      <!-- … -->
    </div>
  </div>
</div>
```

## Keyboard and focus

The menu guide's keyboard model applies inside every menu. The bar adds:

* One tab stop. `Tab` enters at the first top-level trigger. `ArrowLeft` and `ArrowRight` move between triggers and wrap. `Home` and `End` on a trigger enter its menu at the first or last item.
  * Note: which trigger `Tab` returns to. The APG allows the first trigger or the last used; this guide specifies the first. Moving the tab stop with `ArrowLeft`/`ArrowRight` means `Shift`+`Tab` returns to the last trigger reached after keyboard navigation. Pointer use does not move it, so the same sequence can land on another trigger. Either is acceptable; pick one and stay consistent.
* Preview. Focusing a top-level trigger shows its menu and sets `aria-expanded="true"`. Focus stays on the trigger; no item is focused. Blurring the trigger closes a preview-only menu.
* Enter and Space on a preview. Close the preview and keep focus on the trigger. Native `toggle-popover` handles this; do not intercept these keys in script.
* ArrowDown on a preview. Opens the menu and focuses the first item.
* ArrowLeft or ArrowRight in an open top-level menu. Closes it and previews the adjacent menu with focus on its trigger, wrapping. `ArrowDown` then enters it. Left and Right never land inside a menu.
* ArrowRight on a submenu item without a child submenu. Closes the hierarchy and previews the next top-level menu with focus on its trigger. `ArrowDown` then enters it.
* Pointer over another top-level trigger while a menu is open. Closes the open menu and previews the hovered one, focusing its trigger without a ring. With nothing open, hover does nothing.
* Tab. Leaves the bar from a trigger or inside any menu and closes every open menu.

## Implementing the bar

1. Roving tabindex. Set `tabindex="0"` on the first trigger and `-1` on the rest. Move the `0` when `ArrowLeft`/`ArrowRight` moves to another trigger. Do not use a focusgroup: the bar needs preview on focus and menu switching, which focusgroup lacks.
2. Preview on focus. A trigger's `focus` handler calls `menu.showPopover({ source: trigger })` so the menu anchors to it. Ignore focus returning from the trigger's own menu or another window (flag on window `blur`, cleared a tick after window `focus`, or app-switching reopens the last menu). Hide a previewed menu on `blur` unless focus moved into it.
3. Moving between menus. One function closes every open top-level menu, moves the tabindex, and focuses the target trigger; preview on focus does the rest. Call it from `ArrowLeft`/`ArrowRight` on a trigger, from those keys in an open top-level menu, and from `ArrowRight` on a submenu item with no child submenu.

```js
// Direct children only: submenu triggers live inside the bar's nested popovers.
const rootTriggers = [...document.querySelectorAll('[role="menubar"] > [commandfor]')];

// Left/Right always land on the adjacent trigger as a preview, never inside its menu, as in
// native menubars. ArrowDown then enters.
function moveToRootTrigger(from, direction) {
  const next = rootTriggers[(rootTriggers.indexOf(from) + direction + rootTriggers.length) % rootTriggers.length];
  rootTriggers.forEach(trigger => { trigger.tabIndex = trigger === next ? 0 : -1; });
  rootTriggers.map(menuFor).filter(isOpen).forEach(menu => menu.hidePopover());
  next.focus({ preventScroll: true }); // Focusing the trigger previews its menu.
}
```

4. Hover switches open menus. On `pointerenter` of a top-level trigger while another top-level menu is open, hide that menu, focus the hovered trigger without a ring (`focus({ focusVisible: false })`), and let preview on focus show it. With nothing open, do nothing. Keep `:hover`: with nothing open it gives button feedback; with a menu open, hover switches menus and focus follows.
5. Entering from a trigger. `ArrowDown` on a previewed trigger focuses the first item. On a closed trigger, it marks the menu to be entered and calls `trigger.click()`, so the invoker stays the only open path. `Home` and `End` preview the menu if needed, then focus its first or last enabled item.
6. Outside focus. The `document` `focusin` listener that closes every menu must treat the menubar as inside the menu system, or `Tab` landing on a trigger closes the menu it just previewed.
7. Instant switching. Native menubars switch instantly. If menus animate, disable the transition while another menu in the bar is open:

```css
@media (prefers-reduced-motion: no-preference) {
  /* Switching between open menubar menus is instant, as in native menubars. */
  [role="menubar"]:has(> [popover]:popover-open) > [popover] {
    transition: none;
  }
}
```

## Verify before finishing

Test with a real keyboard and mouse; fix and re-test failures. Check the menus against the menu guide's list.

* One tab stop. `Tab` lands on the first trigger once and previews its menu. `Shift`+`Tab` from page content returns to the bar once, not to every trigger.
* Arrow keys. `ArrowRight`/`ArrowLeft` on a trigger preview the adjacent menu, wrapping, without focusing an item. `ArrowDown` enters. Inside an open menu, `ArrowRight`/`ArrowLeft` switch to the adjacent menu as a preview.
* Hover. With File open, pointing at Edit switches instantly. With nothing open, pointing at a trigger does nothing.
* Window focus. Switching windows and back does not reopen the last menu.
* Leaving. `Tab` from a trigger or inside a menu closes everything and leaves the bar.

## Fallback strategies

The bar uses roving tabindex, focus handling, and `showPopover()` (widely supported script), plus `[role="menubar"]:has(> [popover]:popover-open)` to disable switching transitions; without `:has()`, switching animates like a plain open.

The menus use focusgroup, popovers, invoker commands, anchor positioning, and `:has()`. Their fallbacks follow.

### Fallbacks & browser support for focusgroup

focusgroup: Limited availability. Chrome 150 (Jun 2026), Edge 150 (Jul 2026). Unsupported: Firefox, Safari.

Keep `focusgroup="menu nomemory"` in markup. If `'focusGroup' in HTMLElement.prototype` is false, install Up, Down, Home, and End, set `role="menu"` on menu containers, and `role="menuitem"` on buttons with no role. Leave checkable items, `<hr>`, and `role="group"` alone. Never install with native focusgroup. Submenu preview, open, and close are author script either way.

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

Without a package manager, import from a CDN, e.g. `"https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js"`.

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

The Popover polyfill cannot fully emulate top-layer behavior. Avoid making menus a containing block for submenus, which can happen with a `translate` opening transition. Wrap containing-block properties (`filter`, `translate`, `scale`, `transform`, etc.) in `@supports selector(:popover-open)`.

```css
[popover]:has(> [focusgroup~="menu"]){
  @supports selector(:popover-open){
    translate: 0 -.25rem;
  }
}
```

### Fallbacks & browser support for Anchor positioning

css.properties.position-area: Newly available (Baseline 2026-01-13). Chrome 129 (Sep 2024), Edge 129 (Sep 2024), Firefox 147 (Jan 2026), Safari 26 (Sep 2025).

Without CSS Anchor Positioning, a popover uses the UA's centered viewport placement. Never ship that for a menu: it detaches the menu from its trigger, and a centered submenu covers its parent. Gate anchored rules behind `@supports (position-area: block-end)`, and position the menu from script when that fails:

* Place the menu below its trigger (top level) or beside it (submenu). Flip to the other side and clamp to the viewport on overflow.
* Run this in the `toggle` handler when the menu opens, and apply the result as `left` and `top` on the menu. Use `position: fixed` with `inset: auto` and `margin: 0` for viewport-relative coordinates.
* Keep these overrides inside `@supports not (position-area: block-end)` to leave browsers with anchor positioning unaffected.

ToggleEvent source: Newly available (Baseline 2026-05-11). Chrome 140 (Sep 2025), Edge 140 (Sep 2025), Firefox 145 (Nov 2025), Safari 26.5 (May 2026).

If targeting earlier implementations where `showPopover({ source })` does not establish an implicit anchor (no `source` on `ToggleEvent.prototype`), give each trigger a unique `anchor-name` and each menu a matching `position-anchor` from script instead of per-menu CSS.

### Fallbacks & browser support for Invoker commands

Invoker commands: Newly available (Baseline 2025-12-12). Chrome 135 (Apr 2025), Edge 135 (Apr 2025), Firefox 144 (Oct 2025), Safari 26.2 (Dec 2025).

Without invokers, `command="toggle-popover"` does nothing. Use `popovertarget` instead; it has longer support and works with the popover polyfill.

* Mark the menu in `enterOnOpen` unless the click came from the pressed trigger (`pointerTrigger`), so only keyboard opens enter it.
* `Enter` and `Space` still work: they generate a click on buttons.

### Fallbacks & browser support for `:has()`

:has(): Widely available (Baseline 2023-12-19). Chrome 105 (Sep 2022), Edge 105 (Sep 2022), Firefox 121 (Dec 2023), Safari 15.4 (Mar 2022).

If targeting browsers without `:has()`, add a class to each menu popover instead of selecting `[popover]:has(> [focusgroup~="menu"])`.

### Fallbacks & browser support for `sign()`

abs() and sign(): Newly available (Baseline 2025-06-26). Chrome 138 (Jun 2025), Edge 138 (Jun 2025), Firefox 118 (Sep 2023), Safari 15.4 (Mar 2022).

If your Baseline target lacks `sign()`, skip `--bridge-side` and pick the edge and apex nudge with `clamp()`. A large multiplier pushes `--pointer-x` past either bound, producing one end or the other.

```css
@supports not (width: calc(sign(1px) * 1px)) {
  [data-bridge]::before {
    --bridge-edge: clamp(100vw, 50% + var(--pointer-x) * 1e6, 100% - 100vw);
    --bridge-apex: calc(100vw + var(--pointer-x) + clamp(-1 * var(--bridge-slack), var(--pointer-x) * 1e6, var(--bridge-slack)));
  }
}
```

