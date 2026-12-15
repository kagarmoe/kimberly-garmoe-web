# Tabbed interfaces

## Basic markup

Use `focusgroup` instead of manual roving tabindex or ARIA activedescendant for ARIA `tablist` focus management. It supplies `tablist` behavior and assigns container `tablist` and focusable-child `tab` roles.

```html
<div class="tabs">
  <div focusgroup="tablist" aria-label="Web platform technologies">
      <button type="button" id="html-tab" aria-selected="true" focusgroupstart>HTML</button>
      <button type="button" id="css-tab">CSS</button>
      <button type="button" id="js-tab">JavaScript</button>
  </div>
  <div role="tabpanel" aria-labelledby="html-tab" tabindex="0"><!-- content for HTML tab --></div>
  <div role="tabpanel" aria-labelledby="css-tab" hidden="until-found"><!-- content for CSS tab --></div>
  <div role="tabpanel" aria-labelledby="js-tab" hidden="until-found"><!-- content for JavaScript tab --></div>
</div>
```

DO NOT use this or the WAI-ARIA tabs pattern for page navigation, even styled as tabs.

Tablist:
- Prefer `<button>` tabs to avoid reimplementing button behavior and unexpected form submission; add `type=button`.
- Name the tablist with `aria-labelledby` or `aria-label`.
- Use `aria-selected` to show the selected tab.

Tab panels:
- Set `role=tabpanel` on panels and name each via `aria-labelledby` or `aria-label` (e.g. `aria-labelledby` referencing its tab).
- Do not add `aria-controls` to tabs: no screen reader uses it.
- Use `hidden="until-found"` to hide unselected panels while keeping them find-in-page searchable; valueless `hidden` removes them too.
- With `hidden="until-found"`, use `beforematch` to sync tab/panel selection when find-in-page activates another tab.
- Set `tabindex=0` on the visible tab panel if it has no focusable elements; omit it on hidden panels.

- MANDATORY: Render initial state in HTML: `hidden` on non-selected panels, `aria-selected="true"` on selected. Otherwise all panels show before script and overlap in a shared grid cell.

## Keyboard interaction

Tabs select by _focus_ or by _activation_ after focus moves between tabs.

Default to _selection follows focus_: saves a keypress per tab, is more discoverable, matches native radio groups.
Use selection by activation when showing a panel has a cost; arrowing from tab one to five pays it for every tab:
- Panel display is not instant: content is fetched on demand or rendering is slow.
- Selecting a tab has side effects: URL/history changes, analytics, media start, saved state.
- The panel shifts layout significantly (e.g. very different heights push the page around).

With either pattern, focus entering the group must land on the selected item. Default goes to the last focused item, wrong when selection changes without focus (find-in-page, script).
Use `nomemory` and move `focusgroupstart` to the selected tab:

```html
<div focusgroup="tablist nomemory" aria-label="Web platform technologies">
```

```js
for (const tab of tabs) {
  tab.ariaSelected = tab === selected;
  tab.toggleAttribute('focusgroupstart', tab === selected);
}
```

## Styling

### Indicating the selected tab

Style the selected tab from `aria-selected` so visual and accessible states agree.
Do not change tab dimensions with styling (e.g. `padding`, `border`, `margin`, `font-size`, `font-weight`).

- MANDATORY: Do not signal selection with color alone (WCAG 1.4.1); add a shape such as an underline.
- Draw the underline with a pseudo-element border. DO NOT use `box-shadow` or a background: forced colors removes both, hiding the indicator.

```css
[role="tab"] {
  position: relative;
}

[aria-selected="true"] {
  color: var(--accent);

  /* Example: a 3px underline that takes no space */
  &::after {
    content: "";
    position: absolute;
    inset: auto 0 0;
    border-block-end: 3px solid var(--accent);
  }
}
```

To animate, move the pseudo-element to the tablist and tether it to the selected tab with anchor positioning. See `anchor-positioning-tab-underline` (via `npx -y modern-web-guidance@latest retrieve "anchor-positioning-tab-underline"`).


- DO NOT put padding, borders, margins, or backgrounds on the panel. `hidden=until-found` does not use `display: none`; it hides only contents, so hidden panels still render those styles as an empty strip. Put them on a child wrapper.
- `hidden=until-found` panels still take part in grid and flex layout, so `gap` adds space for each hidden panel. Put all panels in one grid cell, or avoid `gap` between them.

See `search-hidden-content` (via `npx -y modern-web-guidance@latest retrieve "search-hidden-content"`) for details.

## Handling tabs that don’t fit

Keep tabs on one row. DO NOT wrap them: wrapped rows make tab order and the selected tab hard to follow.
When tabs exceed available space, scroll the tablist or move overflowing tabs to a popup menu.
Optionally, shrink inactive tabs so more tabs fit before either applies.

1. **Scrolling** keeps all tabs in tablist and keyboard order and supports touch swiping. It needs no script beyond selection. Use by default, always on touch-first interfaces.
2. **An overflow menu** lists hidden tab names at once without scrolling. Use with a few primary tabs plus less used ones, mostly with a pointer. Needs overflow script.
3. **Shrinking inactive tabs** truncates labels. Better for user-created tabs (e.g. open documents in an editor) than fixed short labels. Combine with scrolling or an overflow menu.

### Strategy 1: scrolling

1. Make the tablist a horizontal scroller: `display: flex`, `overflow-x: auto`, `flex: none` on tabs so they never shrink (unless combined with strategy 3).
2. Optional: snap to tab edges with `scroll-snap-type: inline proximity` on the tablist and `scroll-snap-align: start` on tabs. Use `proximity`, not `mandatory`, to let users stop between tabs.
3. Hide the scrollbar and fade tablist edges with tabs beyond, as below. A fade suits tabs better than a shadow and works on any background. See `scrollability-affordance-hints` (via `npx -y modern-web-guidance@latest retrieve "scrollability-affordance-hints"`) for hints.
4. On selection change, scroll the selected tab into view: `scrollIntoView({ block: 'nearest', inline: 'nearest', container: 'nearest' })`. `container: 'nearest'` scrolls only the tablist, not the page. Clicking a partially visible tab reveals it plus the next, so mouse users without horizontal wheels reach all tabs. Covers focusless selection (find-in-page).

#### Fading the edges

Fade edges with a scroller mask: opaque layer minus a gradient band at each end (border-box clip hides the focus outline). Animate band size on the scroll timeline: fades grow from 0 leaving that end and shrink to 0 at the other; no fade when content fits.

```css
@property --fade-start {
  syntax: "<length>";
  inherits: false;
  initial-value: 0px;
}

@property --fade-end {
  syntax: "<length>";
  inherits: false;
  initial-value: 0px;
}

.scroller {
  overflow-x: auto;
  /* Example value: how far each fade reaches */
  --fade-size: 3rem;
  /* Gradient directions and positions are physical, so flip them for right-to-left content */
  --fade-dir: right;
  --fade-start-pos: 0;
  --fade-end-pos: 100%;
  mask:
    linear-gradient(black, black) no-clip subtract,
    linear-gradient(to var(--fade-dir), black, transparent) var(--fade-start-pos) 0 / var(--fade-start) 100% no-repeat no-clip,
    linear-gradient(to var(--fade-dir), transparent, black) var(--fade-end-pos) 0 / var(--fade-end) 100% no-repeat no-clip;
  animation: reveal-fade-start linear both, hide-fade-end linear both;
  animation-timeline: scroll(self inline);
  /* Each fade animates over the first or last --fade-size of scrolling */
  animation-range: 0 var(--fade-size), calc(100% - var(--fade-size)) 100%;

  &:dir(rtl) {
    --fade-dir: left;
    --fade-start-pos: 100%;
    --fade-end-pos: 0;
  }
}

@keyframes reveal-fade-start {
  to {
    --fade-start: var(--fade-size);
  }
}

@keyframes hide-fade-end {
  from {
    --fade-end: var(--fade-size);
  }
}
```

- MANDATORY: Register `--fade-start` and `--fade-end` with `@property`. Unregistered custom properties do not interpolate, so fades jump.
- Set `scroll-padding-inline` (or `scroll-padding-block`) to fade size if the scroller snaps or has focusable items, so snapped and focused items never stop in a fade.
- Vertical scrollers: `to bottom`, bands at `0 0` and `0 100%` with sizes `100% var(--fade-start)` and `100% var(--fade-end)`, `scroll(self block)`, `overflow-y`.
- Right-to-left: flip `--fade-dir` and swap band positions, as in `:dir(rtl)` above. The timeline follows writing direction; gradient directions and mask positions are physical.

### Strategy 2: overflow menu

Hide overflowing tabs and list them in a menu opened by a "More" button after the tablist.
Build the button and menu as a menu button; see `menu` (via `npx -y modern-web-guidance@latest retrieve "menu"`) for structure, positioning, and keyboard behavior.
This covers only tab-specific details.

- **Place "More" outside the tablist.** A tablist may contain only tabs, making it a separate `Tab` stop unreachable by arrows. For arrow access, move focus from the last visible tab to "More" on `ArrowRight`/`End`, and back on `ArrowLeft`; the tablist does nothing at its last tab, so no conflict.
- **Style "More" differently from tabs.** Use an icon (e.g. horizontal ellipsis) with an accessible name, not a text label that looks like a tab.
- **Detect overflow with `IntersectionObserver`**, rooted at the tablist with `threshold: 1`, so partially visible tabs count as overflowed. It reports tabs starting or stopping fit, without layout math.
- **Hide overflowed tabs with `visibility: hidden`**, not `display: none` or `hidden`. They keep their layout box so the observer reports when they fit again, while leaving focus order and the accessibility tree. Set `overflow: clip` on the tablist to avoid page overflow.
- **Mirror each tab as a `menuitem`**. Show only items whose tab is hidden. Activating an item selects and focuses its tab. Focus the tab before hiding the popover; otherwise it returns focus and reselects the previously focused tab.
- **Hide "More" when no tab overflows.** This cannot loop: showing it only narrows the tablist, so at least one tab still overflows.
- **Keep the selected tab in the tablist.** DO NOT move it to the menu or mark "More" selected (it is a button, not a tab). When the selected tab overflows (menu, find-in-page, resize), set `display: none` on preceding tabs, closest first, until it fits; the observer then adds them to the menu. DO NOT reorder tabs (DOM or CSS `order`): removed tabs leave visual and focus order matching. Keep overflowed tabs visible while selected or focused.

```html
<div class="tabs">
  <div class="tablist" focusgroup="tablist nomemory" aria-label="Product details">
    <button type="button">Overview</button>
    <button type="button">Specifications</button>
    <!-- … -->
  </div>
  <!-- Outside the tablist: a tablist may only contain tabs.
       Icon, not text, so it does not read as another tab. -->
  <button type="button" class="more" hidden aria-label="More tabs" aria-haspopup="menu" aria-expanded="false">⋯</button>
  <!-- Menu: see the menu guide. One menuitem per tab. -->
  <!-- Tab panels -->
</div>
```

```js
const observer = new IntersectionObserver(entries => {
  for (const { target: tab, intersectionRatio } of entries) {
    const overflowed = intersectionRatio < 1;
    // CSS: .clipped:not([aria-selected="true"], :focus) { visibility: hidden; }
    tab.classList.toggle('clipped', overflowed);
    menuItemFor(tab).hidden = !overflowed;
  }
  more.hidden = !tabs.some(tab => tab.classList.contains('clipped'));
  reveal();
}, { root: tablist, threshold: 1 });

tabs.forEach(tab => observer.observe(tab));

// Also call after every selection change.
// CSS: .displaced { display: none; }
function reveal() {
  const tab = tabs.find(tab => tab.ariaSelected === 'true');
  const before = tabs.slice(0, tabs.indexOf(tab));
  tabs.forEach(tab => tab.classList.remove('displaced'));
  while (before.length && !fits(tab)) {
    before.pop().classList.add('displaced');
  }
}

// Checks both edges, so it works in either writing direction
function fits(tab) {
  const list = tablist.getBoundingClientRect();
  const { left, right } = tab.getBoundingClientRect();
  return left >= list.left && right <= list.right;
}
```

### Strategy 3: Making inactive tabs smaller

Combine with overflow strategies above to fit more tabs before scrolling or a menu.
It suits user-driven tablists (e.g. a document editor) more than hardcoded UI tablists.

- Inactive tabs shrink; selected stays full width: `flex: 0 1 auto` on tabs, `min-inline-size: max-content` on selected. This overrides `max-inline-size`, so its label never truncates. DO NOT use `flex-shrink: 0`, which cannot transition smoothly (see below).
- Set `min-inline-size` on tabs. Once inactive tabs hit minimum, scrolling or the overflow menu handles remaining overflow.
- Truncate shrunk labels with `text-overflow: ellipsis`. Put the label in its own element so `overflow: hidden` applies only to text, never an adjacent icon.
- Keep the full label in DOM for accessible name and find-in-page. Reveal it by scrolling the label on hover and on focus with manual activation; automatic activation already selects and widens the focused tab. See `single-line-overflow` (via `npx -y modern-web-guidance@latest retrieve "single-line-overflow"`).
- If tabs have icons, keep the icon visible and truncate only the label so a minimum-width tab stays recognizable.
- Transition `min-inline-size` for smooth tab resizes. Set `interpolate-size: allow-keywords` on the tablist to interpolate to/from `max-content`; no view transition needed. Only transition with `prefers-reduced-motion: no-preference`. `flex-shrink` cannot transition (any value above 0 shrinks a tab to minimum on overflow).



## Fallback strategies

### Fallbacks & browser support for focusgroup

Browser support for focusgroup: Limited availability.
Supported by: Chrome 150 (Jun 2026) and Edge 150 (Jul 2026).
Unsupported in: Firefox and Safari.

Load `@microsoft/focusgroup-polyfill` only when native support is missing:

```js
if (!(Object.hasOwn(HTMLElement.prototype, 'focusGroup'))) {
  const { polyfill } = await import('@microsoft/focusgroup-polyfill');
  polyfill();
}
```

- Use the `focusgroup` and `focusgroupstart` attributes, not the `focusGroup` property, which the polyfill does not add.
- The polyfill does not notice items hidden or shown later: add `focusgroup="none"` while an item is hidden.

### Fallbacks & browser support for `hidden=until-found`

Browser support for hidden="until-found": Limited availability.
Supported by: Chrome 102 (May 2022), Edge 102 (May 2022), and Firefox 148 (Feb 2026).
Unsupported in: Safari.

Treat `hidden=until-found` as an enhancement. Do not polyfill it: find-in-page cannot be reproduced across browsers.
No feature detection is needed when setting it from script: in unsupported browsers, `panel.hidden = 'until-found'` sets boolean `hidden`, hiding the panel and removing it from search.

### Fallbacks & browser support for `interpolate-size`

Browser support for interpolate-size: Limited availability.
Supported by: Chrome 129 (Sep 2024) and Edge 129 (Sep 2024).
Unsupported in: Firefox and Safari.

No fallback needed: without `interpolate-size`, tabs resize instantly instead of transitioning.

### Fallbacks & browser support for scroll-driven animations

Baseline status for Scroll-driven animations: Newly available. It's been Baseline since 2026-10-27.
Supported by: Chrome 115 (Jul 2023), Edge 115 (Jul 2023), Firefox 159 (Oct 2026), and Safari 26 (Sep 2025).

Without scroll-driven animations, fades never show; shadows also fail without scroll-state queries. Use a last-resort fallback below.

#### Shadows on a solid background: background attachment

If the scroller has a solid background, draw shadows with backgrounds instead: works in every browser without JavaScript.
Each shadow is a `scroll` background that stays at the edge of the scrollport.
Each shadow has a cover: a `local` background in the scroller's own color that scrolls with content.
At either content end, its cover sits atop and hides its shadow. Scrolling away from that end moves the cover, showing the shadow.

```css
@supports not ((container-type: scroll-state) or (animation-timeline: scroll())) {
  .scroller {
    background:
      /* Covers: scroll with the content. Must use the scroller's own background color. */
      linear-gradient(var(--surface) 30%, transparent) top / 100% 2.5rem no-repeat local,
      linear-gradient(transparent, var(--surface) 70%) bottom / 100% 2.5rem no-repeat local,
      /* Shadows: stay at the edges of the scrollport */
      radial-gradient(farthest-side at 50% 0, rgb(0 0 0 / .15), transparent) top / 100% .75rem no-repeat,
      radial-gradient(farthest-side at 50% 100%, rgb(0 0 0 / .15), transparent) bottom / 100% .75rem no-repeat,
      var(--surface);
  }
}
```

Shadows paint behind content, so opaque content backgrounds hide them. Then use the `IntersectionObserver` fallback below.

#### Fades, or shadows on any background: `IntersectionObserver`

Use `IntersectionObserver` to mark edges with more content, showing hints from those attributes. Observe the scroller's first and last children with root scroller and `threshold: 1`; a non-fully-visible child means more beyond.

```js
if (!CSS.supports('animation-timeline', 'scroll()')) {
  for (const scroller of document.querySelectorAll('.scroller')) {
    const [first, last] = [scroller.firstElementChild, scroller.lastElementChild];
    // rootMargin: without it, sub-pixel widths can leave an edge child a fraction of a pixel short of fully visible
    const observer = new IntersectionObserver(entries => {
      for (const { target, intersectionRatio } of entries) {
        scroller.classList.toggle(target === first ? 'more-start' : 'more-end', intersectionRatio < 1);
      }
    }, { root: scroller, threshold: 1, rootMargin: '1px' });

    observer.observe(first);
    observer.observe(last);
  }
}
```

```css
/* Shadows */
.scroller.more-start::before,
.scroller.more-end::after {
  opacity: 1;
}

/* Fades */
.scroller {
  transition: --fade-start .2s, --fade-end .2s;

  &.more-start {
    --fade-start: var(--fade-size);
  }

  &.more-end {
    --fade-end: var(--fade-size);
  }
}
```

If one child exceeds the scroller size (e.g. a long article), it is never fully visible, so both hints always show. Observe sentinels instead: empty elements added at each end. An out-of-view sentinel means more content beyond.

```js
// Must be valid children of the scroller (e.g. <li aria-hidden="true"> in a list)
const [start, end] = [document.createElement('div'), document.createElement('div')];
for (const sentinel of [start, end]) {
  // A zero-size sentinel at the very edge never counts as intersecting
  sentinel.style.cssText = 'min-inline-size: 1px; min-block-size: 1px';
}
scroller.prepend(start);
scroller.append(end);
// Observe them as above, with the default threshold, using !isIntersecting instead of intersectionRatio < 1
```
