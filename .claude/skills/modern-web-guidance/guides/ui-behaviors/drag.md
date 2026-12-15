# Build a Draggable Element
Add dragging to existing floating element (panel, palette, toolbar, inspector, dialog). Dragging doesn't determine display, dismissal, stacking, focus.
## Use a dedicated handle
Start dragging from dedicated handle when element contains selectable text, buttons, inputs, links, to keep contents usable. Make handle focusable for keyboard movement, with accessible name mentioning arrow-key interaction. Give it `button` role so screen reader users receive accessible name. Apply `cursor: grab`/`grabbing`, `touch-action: none`, and both `user-select: none` and `-webkit-user-select: none` to handle—not whole draggable element—so outside text stays selectable and touch gestures behave normally:
```css
.drag-handle {
  cursor: grab;
  touch-action: none;
  -webkit-user-select: none;
  user-select: none;
}

.drag-handle.dragging {
  cursor: grabbing;
}
```
## Preserve pointer position and reachability
Use viewport-relative positioning like `position: fixed` when clamping movement to viewport.
- Start drag only for primary pointer button (`event.button === 0`).
- Record pointer offset on `pointerdown` and use it on every move so element doesn't jump when grabbed away from its corner.
- Keep drag active after pointer leaves handle. Default to `setPointerCapture()` and clear dragging state on `lostpointercapture`. If handle may be removed/re-rendered mid-drag, use document-level `pointermove`, `pointerup`, and `pointercancel` listeners instead; capture is lost in case.
- Optionally wait for roughly 4px of movement before entering dragging state, so click on handle doesn't trigger drag styling. With pointer capture, movement listeners can stay on handle:
```js
handle.addEventListener('pointerdown', (event) => {
  const control = event.target.closest('button, input, select, textarea, a');
  if (event.button !== 0 || (control && control !== handle)) return;

  const rect = draggable.getBoundingClientRect();
  offsetX = event.clientX - rect.left;
  offsetY = event.clientY - rect.top;
  handle.setPointerCapture(event.pointerId);
});

handle.addEventListener('pointermove', (event) => {
  if (!handle.hasPointerCapture(event.pointerId)) return;
  handle.classList.add('dragging');
  moveTo(event.clientX - offsetX, event.clientY - offsetY);
});

handle.addEventListener('lostpointercapture', () => {
  handle.classList.remove('dragging');
});

function moveTo(left, top) {
  const maxLeft = Math.max(0, window.innerWidth - draggable.offsetWidth);
  const maxTop = Math.max(0, window.innerHeight - draggable.offsetHeight);

  draggable.style.left = `${Math.max(0, Math.min(left, maxLeft))}px`;
  draggable.style.top = `${Math.max(0, Math.min(top, maxTop))}px`;
}
```
Clamp every pointer and keyboard position through same helper so element stays reachable. Re-clamp its current position after viewport/element-size changes. For layout-heavy elements, translate during drag to avoid per-frame layout, then commit final position to `left` and `top` on release. Do not change element size while dragging.
## Provide keyboard movement
When handle has focus, move element with arrow keys and call `preventDefault()` for those keys. Use same clamped helper as pointer movement. A 15px increment is reasonable start; adapt it to component size and precision needs.
## Dialog-specific note
A `<dialog>`/`[popover]` can use this mechanism with its header in addition to separate drag handle. Set `margin: 0` before assigning `left` and `top`; browser default margins interfere with manual positioning. For dialog/popover opening, closing, focus, and dismissal, see `declarative-dialog-popover-control` (via `npx -y modern-web-guidance@latest retrieve "declarative-dialog-popover-control"`) and `platform-controls-dismiss-dialog` (via `npx -y modern-web-guidance@latest retrieve "platform-controls-dismiss-dialog"`).
## Accessibility requirements
Drag handle exposed to assistive technologies must be dedicated button, not just scripted draggable dialog header. This exposes button to screen reader users with appropriate role and accessible name. E.g., native button:
```html
<button type="button" aria-label="Notes panel handle. Use arrow keys to move.">
  <!-- handle icon -->
</button>
```
Ensure draggable element can be moved/operated with single pointer without dragging (e.g. Clicks/taps). UI depends on use case. Examples:
- Kanban boards: "move to column" menu/buttons
- Maps: Directional pan buttons
- Sliders: Clicking on track, and sometimes adjusting value via linked `<input>`
- Floating panels and dialogs: Background grid where clicking cell moves element to new position, drag handle is menu button with items to reposition element ("Dock left", "Move left", "Dock top", "Move up", "Dock right", "Move right", "Dock bottom", "Move down") Give screen reader users feedback when draggable element moves. Use visibly hidden live region so updates are announced. Include region on page load so it's registered.
```html
<div class="visually-hidden" aria-live="polite"></div>
```
Update region when draggable element is moved:
```html
<div class="visually-hidden" aria-live="polite">
  [Name of element] moved [new position]
</div>
```
Do not display raw coordinates for position; prefer descriptive name (e.g. "docked left", "moved left", "moved up", etc.)/omit it if there is no meaningful description. Message can be removed after second, as it will be announced and no longer relevant. As keyboard interaction may not be obvious for some users, give help button in draggable element reveals keystrokes to perform operation.
## Fallback strategies
When dragging only repositions component, treat it as progressive enhancement: Without JavaScript, keep element, content, and controls visible, readable, and functional in sensible default position. Do not expose non-functional drag handle: If it's standalone grip control, hide it by default and reveal it on JavaScript init; if header doubles as handle, attach its drag affordances on JavaScript init. User-select: Limited availability. Support: Chrome 54 (Oct 2016), Edge 79 (Jan 2020), and Firefox 69 (Sep 2019). No support: Safari. Include `-webkit-user-select: none` before `user-select: none` so text selection stays suppressed during dragging in Safari.