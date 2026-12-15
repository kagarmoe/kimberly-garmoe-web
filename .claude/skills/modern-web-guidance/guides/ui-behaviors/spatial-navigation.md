# Spatial Navigation (Directional Keypad Focus)

Directional focus navigation (arrow keys or D-Pads) lets keyboard-only and alternative-input users move between interactive items by visual 2D layout. It helps spatial interfaces (media rails, dashboard panels, nested catalogs). Implement it carefully to avoid breaking native behavior e.g. viewport scrolling.

This guide covers performant, accessible 2D directional navigation inside composite widgets.

---

### Core Architectural Principles

Follow these rules for custom arrow-key spatial focus:

1. **Limit to composite widgets**: Don't override arrow keys in normal document text flow or simple vertical lists expect sequential Tab navigation. Use it only with matching composite role. See `accessibility` (via `npx -y modern-web-guidance@latest retrieve "accessibility"`) for general document flow guidance.
2. **Preserve native boundary scrolling**: If no focusable element exists in pressed direction, **don't prevent default browser behavior**. Let event bubble so browser scrolls viewport natively. Unconditional arrow-key overrides break accessibility (WCAG 1.4.10).
3. **Ensure focus visibility and alignment**: When focus changes, scroll newly focused element into view (e.g. `scrollIntoView({ block: 'nearest', inline: 'nearest' })`).
4. **Coordinate with layout system**: Calculate candidate positions from live bounding geometry (`getBoundingClientRect()`) for each keypress. Don't assume DOM order or fixed grid matches visual layout. See `css-layout` (via `npx -y modern-web-guidance@latest retrieve "css-layout"`) for modern layout recommendations.

---

### Accessible Focus Management

Spatial container must have one tab stop for sequential Page Tab navigation. Inside widget, manage focus with **Roving Tabindex Pattern**:
* Active item has `tabindex="0"`.
* All inactive items have `tabindex="-1"`.
* On navigation, move focus programmatically by changing `tabindex="0"` and calling `focus()`.

Roving tabindex works with screen readers only when container and items have correct composite-widget roles and states (e.g. grid/gridcell, listbox/option). Tabindex alone is not sufficient.

- For rows of interactive elements, use `grid` semantics.
- For multiple interactive elements update related content when selected, use `tablist` semantics.
- For list of suggested items populate related input field when selected, use `combobox` semantics.
- For list with one or more selectable options, use `listbox` semantics.
- For collection of interactive items with clear hierarchy, use `tree` semantics.
- For grid-like pattern with expandable items and clear hierarchy, use `treegrid` semantics.

---

### Visual Candidate Selection

In asymmetrical, wrapped, or grid layouts, index-based mapping fails. Derive candidates from live visual geometry for current keypress:

* **Candidates**: Use focusable descendants of widget container pass `checkVisibility()`. Hidden elements can have zero-sized rect at `(0, 0)` and must not become accidental `up` or `left` targets.
* **Geometry**: Read `getBoundingClientRect()` for focused element and each candidate on keypress. Don't cache rects globally: layout can change for many reasons, and few geometry reads are cheap for user-paced key event.
* **Direction filter**: Candidate is in pressed direction only when its near edge is at or past current element’s far edge on axis, with small tolerance for sub-pixel rounding. For `right`, require `candidate.left >= current.right - tolerance`. Don't compare centres to test direction.
* **Aligned candidates first**: Among candidates pass direction filter, prefer those whose perpendicular extent overlaps current element. Choose smallest gap on navigation axis, breaking ties by smallest perpendicular centre offset. This keeps navigation in adjacent visual row or column, even for unusually wide item.
* **Fallback scoring**: If no candidate overlaps on perpendicular axis, score remaining candidates as `gap + w * perpendicularCentreOffset` and choose minimum. Start with `w >= 2`, then tune for layout; larger weight favours closer alignment.
* **No candidate**: Return nothing. Don't call `preventDefault()` in event handler. Let browser scroll natively.

Exact implementation can vary. Keep direction test edge-based, and apply overlap preference before weighted fallback. This is algorithm's crux; don't present cache or fixed weight as universally correct.

---

### Keypress Integration & Scroll Cooperation

Your event router must prevent standard viewport scrolling **only** when valid spatial focus transition occurs:

* Don't intercept event when modifier key is held, when `e.defaultPrevented` is true, or when innermost event target handles arrow keys itself. Use `e.composedPath()[0]`, not only `e.target`, because `e.target` can be retargeted to shadow host. Practical editable/control check is `target.matches(':read-write, select, input[type="range"], [role="slider"]')`; closed shadow roots can't be inspected.
* Scope listener to widget container so multiple spatial widgets can coexist on page.
* Act only when focused element is itself candidate. If items contain focusable controls, make them candidates or leave them alone. Don't resolve parent with `closest()`.
* When candidate is found, call `preventDefault()`, update roving `tabindex`, call `focus()`, and use `scrollIntoView({ block: 'nearest', inline: 'nearest' })`.
* When no candidate is found, return without `preventDefault()` so native scrolling continues.

---

Don't add single-character shortcuts e.g. `h`/`j`/`k`/`l` or `W`/`A`/`S`/`D` for spatial navigation. Arrow keys are not character keys. Preserving native scrolling when no candidate exists avoids blocking viewport movement.
