# Rearrange Items with Drag and Drop

Add reordering to existing vertical or horizontal list or row. Reorder real DOM children, not CSS `order` or `flex-direction: *-reverse`, so visual, keyboard, and reading order stay aligned. For free-form 2D repositioning of floating element e.g. dialog or toolbar, see `drag` (via `npx -y modern-web-guidance@latest retrieve "drag"`). This guide covers one axis at a time; not grids, wrapped layouts, or moving items between lists.

When items contain interactive controls or selectable text, use dedicated drag handle, not whole item. Then set up pointer drag:

- Start pointer drags only for primary button. Record initial pointer offset.
- Apply `cursor: grab`/`grabbing`, `touch-action: none`, and `user-select: none` to handle, so item text stays selectable and page scrolls outside handle. Scope `touch-action: none` to handle only: it disables touch scrolling over element, acceptable on small handle (rest of item and page still scroll), but traps scrolling on whole item or list.
- Pointer leaves handle as soon as drag moves, so `:active` on handle can't keep grabbing cursor. Toggle class on root element for drag (remove it in drag-end cleanup), and set `cursor: grabbing` on it and its descendants.

## Keep movement active while reordering

Keep drag active and find destination reliably:

- **Capture pointer.** Keep drag active after pointer leaves handle with `handle.setPointerCapture(event.pointerId)` on `pointerdown`. Clean up on `lostpointercapture` unless capture was deliberately re-established after `before()` move (see `moveBefore()` below).
- **Follow one pointer.** Remember `pointerId` started drag. Ignore `pointerdown`, `pointermove`, `pointerup`, and `pointercancel` from other pointers, so accidental second touch (e.g. thumb holding phone) can't start competing drag or end active one.
- **Let `Escape` cancel.** On `Escape`, record item's current rect, clear its drag `translate` without moving it in DOM, scroll its slot back into view if container scrolled, animate it back from recorded rect, and announce cancellation.
- **Find destination from layout, not `event.target`.** Pointer capture redirects `pointermove` `event.target` to capturing handle. Clamp pointer to container bounds on list axis, and compare it with each sibling's layout midpoint. For vertical list, use `offsetTop + offsetHeight / 2`, with `position: relative` on container and `clientTop` and `scrollTop` accounted for. Drop spot is before first sibling whose midpoint is below pointer, or at end if none is. For horizontal row, use `offsetLeft + offsetWidth / 2` with `clientLeft` and `scrollLeft`. `offsetLeft` and `scrollLeft` share one coordinate space in both reading directions (`scrollLeft` is negative once right-to-left row scrolls), so same sum works for either. In right-to-left row, DOM order runs right to left, so insert before first sibling whose midpoint pointer is already past, not first it has not reached.
- **Why layout midpoints.** Layout positions ignore in-flight `translate` animations and padding gaps, so pointer past either edge reliably resolves to first or last place. `document.elementFromPoint()` hit-tests painted positions and can miss items while siblings animate. Use `document.elementFromPoint(event.clientX, event.clientY)` only when destination is one of several containers (e.g. board columns).

While dragging, communicate where item will drop. Reserve space, show explicit drop marker, or show clone at target position. With drop marker, consider collapsing source slot so marker alone signals destination. Avoid marker plus leftover gap suggests second drop target.

Don't reorder while pointer moves: shifting siblings feel jittery. Keep source item in its slot and show drop marker. Default for single-axis list:

- **Render marker, not shift.** Set `data-drop` on list during drag, and draw marker with its `::before` (ring) and `::after` (line), both `position: fixed; pointer-events: none`. Don't append element to `<body>`.
- **Place it in gap.** On each drop-spot update and scroll step, set `--drop-x`, `--drop-y`, `--drop-w`, and `--drop-h` from neighbors' `getBoundingClientRect()`. Center line in gap between previous and next item (on inline axis, flipped in right-to-left, for rows). Don't use CSS anchor positioning (it drifts while autoscrolling). Keep `transform`, `filter`, and `contain` off list and its ancestors.
- **Skip no-op drops.** Show no marker when drop spot is item's own slot. Remove `data-drop` and custom properties when drag ends.
- **Make it themeable.** Drive color, line size, ring size, gap, lifted-item opacity, and shadow from custom properties (e.g. `--drop-marker-color`) with defaults suitable to host design system. Use `Highlight` under `forced-colors: active`.
- **Move once on release.** On `pointerup`, if drop spot differs from item's current next sibling, move existing node atomically with `container.moveBefore(item, referenceNode)` instead of recreating it. This preserves internal state (focused controls, input values, scroll position, media, custom element instances) and active pointer capture. Keyboard moves use same call on each step. Then animate move:

- **Animate every move.** Items should visibly travel, not jump, including release and keyboard moves. Record each sibling's `getBoundingClientRect()` before move. Then animate `translate` property from old offset (both axes, correcting for scroll) to `0 0` (FLIP).
- **Animate release.** On pointer release, animate from released position to final rect (FLIP), measured after finishing item's in-flight animations (`item.getAnimations().forEach((animation) => animation.finish())`), because otherwise rect includes animation offset. Keep it raised until animation finishes.
- **Respect reduced motion.** Skip animations under `prefers-reduced-motion: reduce`.
- **Lift real item; don't clone it.** Keep dragged item in DOM and its layout slot. Follow pointer with `translate` (add list's scroll change since grab so auto-scroll keeps it under pointer). Give it `position: relative`, raised `z-index`, slight `scale`, shadow, and `pointer-events: none`. Its empty slot shows where it was picked up. Clone duplicates IDs, loses state, breaks descendant selectors, framework bindings, and `idref`s, and becomes invalid markup outside list. On release, animate from dragged position to new spot.
- **Handle quick re-grab.** Don't clear item's drag state from finished animation callback if new drag of item has started.

## Scroll while dragging

If items live in scrollable container, scroll it while pointer is near or beyond its start or end edge on list axis (top and bottom, or left and right for row, using `scrollTop` or `scrollLeft`), so off-screen items stay reachable, especially on small viewports. Run `requestAnimationFrame` loop for drag. Scale scroll speed with how far pointer is into edge zone (dragged item's size on list axis, capped at third of container size so zones never overlap), increasing beyond edge up to cap, using frame time, not fixed step. After each scroll change, re-run drop-spot detection with last pointer position, clamped into container bounds, because pointer has not moved. Avoid `scroll-behavior: smooth` on container. Give it space on every side so focus rings and elevation shadows are not clipped. Space must cover focus ring outline width and offset plus grabbed item's scale growth (about 1rem for 3px outline, 2px offset, and `scale(1.02)`). `overflow-y: auto` clips on x axis. Put end space (bottom, or inline-end for row) on last item's margin, not container padding, because some engines omit grid or flex container's end padding from scrollable overflow. Cancel loop when drag ends.

## Support keyboard reordering

Provide keyboard-accessible alternative to pointer reordering. Choose interaction fits how often users reorder and how easily they must discover it:

- **Visible movement controls or actions menu**: Best default for discoverability and screen-reader compatibility, because standard buttons work in screen-reader browse modes without intercepting arrow keys. Use actions menu when persistent inline buttons add too much visual clutter.
- **Direct arrow keys (or modifier + arrow keys, e.g. `Alt` + arrow keys) on focusable handle or item**: Suits frequent reordering with minimal UI chrome. Give handle accessible name identifying both item and reorder action. Screen-reader browse modes may intercept bare arrow keys on `<button>` handle unless paired with explicit movement controls or modifier keys.
- **Grab–move–drop mode (`Space` or `Enter` to pick up, arrow keys to move along list axis, `Space` or `Enter` to drop, `Escape` to cancel)**: Arrow keys do nothing until grabbed, avoiding conflicts with screen-reader navigation. Toggle `aria-pressed` on handle. Announce grabbed state and available keys on pickup. Restore original DOM position on `Escape`. Drop when handle itself loses focus (not only when focus leaves whole list, since next stop is often another control in same item), ignoring blur caused by move itself.

Keys follow list axis: `ArrowUp`/`ArrowDown` for vertical list, `ArrowLeft`/`ArrowRight` for row. Arrow keys follow visual direction, so in right-to-left row `ArrowLeft` moves item later in DOM and `ArrowRight` earlier. Ignore other axis's keys. Use matching direction labels and icons on move buttons, and name direction in announcement.

For any approach, announce item and its new position in polite live region. Reset its text and delay update briefly (see `moveBefore()` fallback below) so moves refocus handle are still announced. Announce only when position changed (not for click or drop in place), but still announce cancellation. Show focus and grabbed state on item being moved, not only handle:

- **Keep item in view.** After each keyboard move (including `Escape` restoring original position) and pointer drop, call `item.scrollIntoView({ block: 'nearest', inline: 'nearest' })` after move but before animation, because in-flight `translate` skews scroll target. Restore focus afterwards with `focus({ preventScroll: true })` so browser does not scroll again. Give items `scroll-margin` matching container space around them.
- **Reveal whole item on keyboard focus.** Otherwise browser scrolls only focused handle into view and clips rest of item and its focus ring. When keyboard focus enters item (e.g. with `Tab`), scroll item same way (`block` and `inline` both `'nearest'`) from `focusin` handler checks `:focus-visible` and skips items with running animations.
- **Draw focus ring on item** with `.item:has(.handle:focus-visible)`. For grab–move–drop handles, show visible key hint on focused item (`aria-hidden="true"` element reading "Space to reorder", switching to "Arrows to move · Space to drop · Esc to cancel" while grabbed; keep instructional text in DOM, not CSS `content`, so it stays translatable). Fade handle slightly at rest so reordering reads as available. Also apply handle's hover style on `:focus-visible` (`.handle:is(:hover, :focus-visible)`) so sighted keyboard users see it is activatable. Use fill, not outline, so it does not read as second focus ring, and give grabbed (`aria-pressed`) state its own pressed look.
- **Elevate grabbed item** with full opacity, slight `scale()`, and `box-shadow`. Avoid rotation, especially for single-axis movement.
- **Keep layout shrinkable.** Make each row's flexible column shrinkable (`minmax(0, 1fr)` with form controls at `width: 100%`) so movement controls stay visible on narrow viewports without horizontal scrolling.

### Align reading order with visual layout

Keep DOM and keyboard focus order understandable against visual layout. If separate controls provide reordering, make item's context available before or alongside them. If drag handle is focusable, give it accessible name identifying item and its reordering function. Position controls to suit layout and writing direction without confusing reading or focus order.

For complex layouts where visual and DOM order can't align naturally, use **`reading-flow`** CSS property inside grid/flex containers so tab order follows visual coordinates, not DOM source order:
```css
.task {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto; /* minmax(0, ...) lets the middle column shrink at narrow widths */
  reading-flow: grid-rows; /* Follows visual layout and tab order by row */
}
```

### Disable boundaries and safeguard focus
Keep moves within valid destinations. If items can move between containers, make those destinations available to keyboard users too. At container boundary, prevent further movement only when no valid destination exists in direction.

After moving item, keep focus on its handle. With separate movement buttons, keep focus on activated button or shift it to alternative movement control on same item when activated control disables.

## Decide on fallback behavior

When reordering is supplementary, keep collection readable and usable in default DOM order without JavaScript. If order represents user-controlled data or directly affects behavior, e.g. task priority, playlist order, or workflow sequence, treat reordering as essential. Provide required pointer and keyboard interactions, not static order as equivalent behavior.

## Browser support and fallback strategies

### `moveBefore()`

Support for moveBefore(): Limited availability.
Supported by: Chrome 133 (Feb 2025), Edge 133 (Feb 2025), and Firefox 144 (Oct 2025).
Unsupported in: Safari.

If your Baseline target lacks `moveBefore()`, feature-detect with `'moveBefore' in Element.prototype` and fall back to `referenceNode.before(item)` (or `container.append(item)` when no reference node) with existing item node. Because `before()` removes and reinserts node, handle two side effects:

- **It drops active pointer capture.** Keep `pointermove`, `pointerup`, and `pointercancel` listeners on `document`, where captured events still bubble. After move, re-call `handle.setPointerCapture(event.pointerId)` when `hasPointerCapture()` is false. End drag on `lostpointercapture` only if capture is not re-established.
- **It blurs focused descendants.** Explicitly call `.focus()` on active handle or movement button after moving. Also delay live-region update by about 500 ms (debounced, clearing previous message first), because focus re-announcement otherwise swallows position announcement in screen readers e.g. VoiceOver in Safari.

### `reading-flow`

Support for reading-flow: Limited availability.
Supported by: Chrome 137 (May 2025) and Edge 137 (May 2025).
Unsupported in: Firefox and Safari.

Without `reading-flow`, sequential focus navigation follows DOM source order. Structure each item's DOM order so interactive controls appear in logical reading and tab sequence without CSS visual reordering.

### `user-select`

Support for user-select: Limited availability.
Supported by: Chrome 54 (Oct 2016), Edge 79 (Jan 2020), and Firefox 69 (Sep 2019).
Unsupported in: Safari.

Include `-webkit-user-select: none` before `user-select: none` on drag handle so text selection stays suppressed during dragging in Safari.
