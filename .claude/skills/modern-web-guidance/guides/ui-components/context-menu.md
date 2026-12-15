# Context Menu

Context menus offer quick actions for items/regions. Lists use a button to open them. They can open on right-click or long-press (some platforms). This leaves primary click/touch for selection, navigation, or drag-and-drop.

- **Right-click + Visible Menu Button (Recommended):** Use when the menu is the main action path; supports touch, keyboard, and discoverability.
- **Visible Menu Button Only:** Use when right-click is unnecessary.

Right-click Only works only if the item is selectable first, and actions exist elsewhere (e.g., toolbar).

## Implementation

### 1. Shared foundation

Follow the `menu` guide (`npx -y modern-web-guidance@latest retrieve "menu"`) to build popover content.

Each context menu needs a unique ID.

```html
<!-- The menu container -->
<div popover id="context-menu">
  <div focusgroup="menu nomemory" aria-label="Context Menu">
    <button type="button">Edit</button>
    <button type="button">Share</button>
    <button type="button">Delete</button>
  </div>
</div>
```

Use CSS Anchor Positioning to align the popover to its anchor and prevent overflow.

```css
/* Position the popover relative to its anchor */
[popover] {
  margin: 0;
  inset: auto;
  /* Use position-area to align the menu relative to the anchor */
  position-area: block-end span-inline-end;
  position-try: flip-inline, flip-block, flip-start;
}
```

### 2. Method A: Right-Click Trigger (Cursor-Anchored)

Position an invisible anchor with JavaScript on right-click for cursor placement. Some platforms (not iOS Safari) may use long-press; this is not universal. Place this before the visible button in the trigger.

```html
<span class="menu-anchor"></span>
```

```css
/* An invisible anchor that follows the cursor */
.menu-anchor {
  position: fixed;
  inline-size: 0;
  block-size: 0;
}
```

Listen for `contextmenu` to stop default menu and `pointerup` to get coordinates and open popover. Move focus to the first enabled button.

```js
const card = document.querySelector('.card');
const menuAnchor = card.querySelector('.menu-anchor');
const popover = card.querySelector('#context-menu');

function openContextMenu(e) {
  const x = e.clientX;
  const y = e.clientY;

  // Move the anchor element to the cursor position
  // Use physical rather than logical to match clientX/clientY.
  menuAnchor.style.left = `${x}px`;
  menuAnchor.style.top = `${y}px`;

  // Open the popover and associate it with the anchor source.
  // MANDATORY: Use showPopover({source}) to establish the implicit anchor.
  popover.showPopover({ source: menuAnchor });
  // In the popover's `toggle` event, check for popover in `enterOnOpen`, and move focus to the first button.
  enterOnOpen.add(popover);
}

card.addEventListener('contextmenu', (e) => {
  // Prevent the browser's default context menu
  e.preventDefault();
});

card.addEventListener('pointerup', (e) => {
  // button 2 = right mouse click
  if (!(e.button === 2 || e.ctrlKey)) return;
  openContextMenu(e);
});
```

### 3. Method B: Visible Menu Button (Element-Anchored)

Add a visible button to toggle the popover for touch users or discovery. Use `command` and `commandfor` declaratively; place the popover after this `<button>`.

Button must be at least 24x24 CSS pixels if on interactive content. Otherwise, no interactive element can be within 12px radius, and it must not intersect the 24px diameter circle of other undersized targets.

Keep the button visible always for discoverability (voice/cognitive disabilities); do not show only on hover/focus.

```html
<button type="button" 
  command="toggle-popover" 
  commandfor="context-menu"
  aria-haspopup="menu" aria-expanded="false"
  aria-label="Actions for item 1">
  <!-- Visual trigger (e.g. three dots icon) -->
</button>
```

`command` sets the popover's implicit anchor like `source` in `showPopover({source})`, without `anchor-name` or `position-anchor`. In a list, include the item name in `aria-label` for distinct accessible names for each trigger and `aria-labelledby` menu. Keep `aria-expanded` synced with popover state.

### 4. Differentiating between methods

Check `event.source` in `beforetoggle` to differentiate the source (e.g., for positioning) and set a styling attribute.

```js
popover.addEventListener('beforetoggle', (event)=>{
  if (event.newState === "open") {
    popover.setAttribute("source", event.source?.tagName ?? "");
  }
});
```

```css
[popover][source="button" i]{
  position-area: block-end span-inline-start;
}
```

## Fallbacks

### Fallbacks & browser support for Popover

Popover status: Newly available. Baseline since 2025-01-27.
Supported by: Chrome 116 (Aug 2023), Edge 116 (Aug 2023), Firefox 125 (Apr 2024), Safari 17 (Sep 2023), Safari iOS 18.3 (Jan 2025).

Popover API is mostly **progressive enhancement**, but top-layer promotion, light-dismiss, and `popovertarget` invocation lack CSS-only equivalents. Older browsers need a polyfill, or manual fallback.

**Polyfill:** For `popover` in older browsers, conditionally load [`@oddbird/popover-polyfill`](https://github.com/oddbird/popover-polyfill). **MANDATORY:** Feature-detect `popover` on `HTMLElement.prototype`, and load polyfill **only** if native support is missing. Do NOT load unconditionally.

With a bundler or import map:

```js
// MANDATORY: Feature detect 'popover' on HTMLElement.prototype.
if (!Object.hasOwn(HTMLElement.prototype, "popover")) {
  import("@oddbird/popover-polyfill");
}
```

Without a package manager, import from CDN, e.g. `"https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js"`.

Polyfill caveats:
- Do NOT use the `popover` IDL attribute before polyfill loads: it is not mirrored, the polyfill ignores it, and the property shadows the polyfill's accessor. Use `setAttribute()`/`removeAttribute()` instead.
- **Styling caveat:** Polyfill cannot define `:popover-open`, so it uses `.\:popover-open`. **MANDATORY:** Combine both with `:is()` or `:where()`, or browsers without `:popover-open` discard the rule:

```css
[popover]:is(:popover-open, .\:popover-open) {
  display: block;
}
```

The polyfill patches `querySelector`, `querySelectorAll`, `matches`, and `closest` on documents/elements to match `.\:popover-open` when `:popover-open` is queried; do not list both.

```js
// Good:
const isOpen = element.matches(':popover-open');
// Bad:
const isOpen = element.matches(':popover-open, .\:popover-open');
```

Hide popovers with CSS to prevent showing before polyfill loads:

```css
@supports not selector(:popover-open) {
  [popover]:not(.\:popover-open) {
    display: none;
  }
}
```

### Fallback for Invoker Commands

Invoker Commands status: Newly available. Baseline since 2025-12-12.
Supported by: Chrome 135 (Apr 2025), Edge 135 (Apr 2025), Firefox 144 (Oct 2025), Safari 26.2 (Dec 2025).

If Baseline target lacks Invoker Commands, use `popovertarget`.

```html
<button type="button" 
  popovertarget="context-menu"
  aria-haspopup="menu" aria-expanded="false"
  aria-label="Actions for item">
  <!-- Visual trigger (e.g. three dots icon) -->
</button>
```

### Fallback for Anchor Positioning and ToggleEvent source

Anchor positioning support: Limited.
Supported by: Chrome 157 (Nov 2026), Edge 157 (Nov 2026), Safari 27 (Sep 2026).
Unsupported in: Firefox.

Without CSS Anchor Positioning, set popover `inset` coordinates manually in JavaScript: click coordinates in `openContextMenu` for right-click, or the button's bottom edge for clicks. This differentiates placement but not overflow.

```js
const openContextMenu = (event) => {
  const x = event.clientX;
  const y = event.clientY;
  if(CSS.supports("anchor-name: --a") ){
    menuAnchor.style.left = `${x}px`;
    menuAnchor.style.top = `${y}px`;
  } else {
    popover.style.removeProperty('right');
    popover.style.left = `${x}px`;
    popover.style.top = `${y}px`;
  }

  enterOnOpen.add(popover);
  popover.showPopover({ source: menuAnchor });
};

buttonTrigger.addEventListener("click", (event) => {
  const menu = menuFor(buttonTrigger);
  if (!menu) return;
  // Position the dropdown when anchor positioning is not supported.
  if(!CSS.supports("anchor-name: --a")){
    const {right, width, bottom: y} = event.target.getBoundingClientRect();
    const x = document.body.clientWidth - right;
    menu.style.removeProperty('left');
    menu.style.right = `${x}px`;
    menu.style.top = `${y}px`;
  }
});
```

ToggleEvent source status: Newly available. Baseline since 2026-05-11.
Supported by: Chrome 140 (Sep 2025), Edge 140 (Sep 2025), Firefox 145 (Nov 2025), Safari 26.5 (May 2026).

If `ToggleEvent` source is unavailable but anchor positioning works, set `position-area` in each trigger to differentiate position.

```js
const openContextMenu = (event) => {
  const x = event.clientX;
  const y = event.clientY;
  if(CSS.supports("anchor-name: --a") ){
    menuAnchor.style.left = `${x}px`;
    menuAnchor.style.top = `${y}px`;
    if(!('source' in ToggleEvent.prototype)){
      popover.style.setProperty('position-area', 'block-end span-inline-end')
    }
  } 
  // ...
};

buttonTrigger.addEventListener("click", (event) => {
  const menu = menuFor(buttonTrigger);
  if (!menu) return;
  if(!('source' in ToggleEvent.prototype)){
    menu.style.setProperty('position-area', 'block-end span-inline-start')
  }
  // ...
});
```

### Fallbacks & browser support for focusgroup

Focusgroup support: Limited.
Supported by: Chrome 150 (Jun 2026), Edge 150 (Jul 2026).
Unsupported in: Firefox and Safari.

Load `@microsoft/focusgroup-polyfill` only when native support is missing:

```js
if (!(Object.hasOwn(HTMLElement.prototype, 'focusGroup'))) {
  const { polyfill } = await import('@microsoft/focusgroup-polyfill');
  polyfill();
}
```

- Use `focusgroup` and `focusgroupstart` attributes, not `focusGroup`, as the polyfill omits it.
- Polyfill ignores later hidden/shown items: add `focusgroup="none"` to an item while hidden.