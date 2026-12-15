# Swipe to remove

CSS Scroll Snap gives a smooth, native-feeling swipe with browser scrolling, high performance, momentum physics, and no gesture library.

The pattern works for any single-action swipe (remove, archive, mark as read, snooze). Only the visuals change.

> To snap open action buttons or a side menu **without** automatically committing during the swipe, see `swipe-to-reveal` (via `npx -y modern-web-guidance@latest retrieve "swipe-to-reveal"`).

## How to implement

The component has a **list** (`<ul>`) and **items**. Each item has an outer `<li>`, an inner scroll **track** (scroll container with snap points), and **content** (visible row). Action UI (trash icon, archive label, etc.) sits on either side of content. The list owns shared wiring (lazy setup, new items); each item owns swipe detection.

### Step 1: Mark up the list with track and content

```html
<!-- tabindex="-1" lets focus move here when the last item is removed (Step 4). -->
<h2 id="list-heading" tabindex="-1">Inbox</h2>

<!-- Safari removes list semantics when list-style is none; role="list"
     restores the item count for screen readers. -->
<ul class="SwipeableList" role="list" aria-labelledby="list-heading">
  <li id="list-item-1" class="SwipeableList-item">
    <div class="SwipeableList-track">
      <div class="SwipeableList-content">
        <span class="SwipeableList-label">Item One</span>
        <!-- Swiping can't be done with a keyboard, a single tap or a screen
             reader, so each swipe action needs another way to run it (see
             "Accessibility considerations"). This example gives each swipe
             action its own button. data-direction
             is the swipe direction the button stands in for (Step 4), and
             including the item name in the button text tells screen reader
             users which row it acts on. This example has a single action. -->
        <button type="button" class="SwipeableList-action" data-direction="right">
          Remove<span class="visually-hidden"> Item One</span>
        </button>
      </div>
    </div>
  </li>
  <!-- ...more items... -->
</ul>

<!-- Screen readers only announce changes to a live region that was already
     in the page, so render this empty and fill it on removal (Step 4). -->
<p role="status" class="SwipeableList-status visually-hidden"></p>
```

### Step 2: Configure the track as a horizontal snap container with three snap points

The track has three full-width columns: left spacer (`::before`), content, and right spacer (`::after`). Snapping to a spacer moves content fully off-screen, the rest position after commit.

An `.is-initialized` class on the list item gates track configuration. Before JS upgrades the row, it renders as plain content with no horizontal scroller. Step 4 adds the class after wiring swipe detection, so users cannot swipe prematurely.```css
.SwipeableList {
  list-style: none;
}

.SwipeableList-item {
  /* Establishes a containing block for the absolutely positioned action
     icons (Step 3) and clips overflow during the row's removal
     animation (Step 4). */
  contain: content;
}

/* The track only becomes a scroll snap container after JS upgrades
   the row by adding `.is-initialized` (see Step 4). */
.SwipeableList-item.is-initialized .SwipeableList-track {
  /* Three full-width columns: left spacer | content | right spacer.
     Width is 100% of the track, so each column fills the viewport row. */
  display: grid;
  grid-template-columns: 100% 100% 100%;

  /* Horizontal scroll only; vertical overflow is clipped so the
     reveal stays inside the row. */
  overflow: scroll clip;

  /* Prevent the swipe from chaining into the page scroll or browser
     back-gesture on iOS/Android. */
  overscroll-behavior-x: none;

  /* Hide the scrollbar; the swipe doesn't need one, and the action
     buttons (Step 1) are the visible alternative. */
  scrollbar-width: none;

  /* `mandatory` ensures the track always rests on a snap point
     (spacer or content), never partially scrolled. */
  scroll-snap-type: x mandatory;
}

/* Spacers act as the left and right snap targets, AND carry the action's
   reveal color. As the user swipes, the colored spacer slides into view,
   which is what the user sees behind the content. */
.SwipeableList-item.is-initialized .SwipeableList-track::before,
.SwipeableList-item.is-initialized .SwipeableList-track::after {
  content: '';

  /* `scroll-snap-align` is required to make this a valid snap target,
     but the specific value (`start`/`center`/`end`) doesn't matter here
     because each snap point spans the full width of the scroll
     container, so all alignments resolve to the same resting position. */
  scroll-snap-align: start;

  /* `hsl(0 65% 50%)` is an example value; pick whatever fits your
     design (red here signals "delete"; use a different color for
     archive, mark-as-read, etc.). */
  background-color: hsl(0 65% 50%);
}

.SwipeableList-content {
  /* The content sits above the action icons (Step 3), so it covers
     them until the user swipes. */
  position: relative;
  z-index: 2;

  /* Required to make the content a valid snap target (its resting
     position). As with the spacers above, the specific value doesn't
     matter because the snap points are full-width. */
  scroll-snap-align: start;

  /* The content must paint over the revealed spacer color. */
  background: Canvas;

  /* Row separator (example value; customize to taste). */
  border-bottom: 1px solid #eee;
}

/* Gate `scroll-initial-target` behind `.is-initialized` so it only
   applies once the track is actually a scroll container. Setting it on
   the content before then would let the property walk up to the nearest
   scrollable ancestor (typically the document) and shift the page's
   initial scroll position to bring this row's content into view. With
   the gate, the rule is only live when the row's own track can satisfy
   it, so the initial scroll happens inside the track as intended. */
.SwipeableList-item.is-initialized .SwipeableList-content {
  scroll-initial-target: nearest;
}

/* The track is the focusable scroll container, but its overflow is clipped
   so a default focus ring on the track itself would be invisible. Project
   the focus affordance onto the content element (which paints above the
   track) using `:focus-visible` on the track. */
.SwipeableList-track:focus-visible .SwipeableList-content {
  outline: auto;
  outline-offset: -2px;
}
```

### Step 3: Add the action icons to the list item

Action color lives on spacers (Step 2); the action **icon** lives on the list item, anchored to its left and right edges.

> [!NOTE]
> Here, "left" means the *left side of the row* (revealed by swiping right), and "right" means the *right side* (revealed by swiping left).

The placement, sizing, and motion are a **starting suggestion**, not a requirement. Adjust icon size, insets, threshold-pop scale, transition duration, and pseudo-elements vs. DOM nodes. One mechanical rule: the icon sits behind content (covered pre-swipe) and inside the list item (not scrolling with the spacer).```css
/* Action icons painted on the list item. They're absolutely positioned
   inside the row (which is a containing block thanks to `contain: content`
   on `.SwipeableList-item` from Step 2) and sit at z-index 1, so the
   content element (z-index 2) covers them until the user swipes far
   enough. */
.SwipeableList-item.is-initialized::before,
.SwipeableList-item.is-initialized::after {
  /* Inline an SVG as the action icon. Replace this with whatever icon
     fits the action (archive, checkmark, clock, etc.). The `fill='white'`
     is baked into the SVG so it contrasts with the red spacer background;
     adjust if your background color is light. */
  --action-icon: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='white'><path d='M9 3v1H4v2h1v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V6h1V4h-5V3H9zm0 5h2v9H9V8zm4 0h2v9h-2V8z'/></svg>");

  content: '';
  position: absolute;
  z-index: 1;

  /* The size (`width`) and insets (`left`/`right` below) are example
     values, tune them to match your row height and visual weight.
     The icon fills its box via `background-size: contain`, so changing
     `width` resizes it. */
  width: 1.5em; /* example value, adjust to taste */
  aspect-ratio: 1;
  top: 50%;
  translate: 0 -50%;

  /* Smooth transitions for the icon's visual states: the activate-point
     pop (`scale`, see `.is-activating` below) and the removal fade
     (`scale` + `opacity`, see `.is-removing` below). 0.2s is an example
     duration. */
  transition: scale 0.2s ease, opacity 0.2s ease;

  background: var(--action-icon) center / contain no-repeat;
}
/* Inset from the row edge (example values; adjust to match your layout). */
.SwipeableList-item.is-initialized::before { left: 1.5em; }
.SwipeableList-item.is-initialized::after  { right: 1.5em; }

/* Activating pop: scale the icon up when the user is past the visual
   activate point, so the row's affordance feels reactive. Toggled by JS
   in Step 4. */
.SwipeableList-item.is-activating::before,
.SwipeableList-item.is-activating::after {
  scale: 1.333;
}

/* Removal affordance: fade and shrink the icons as the row collapses.
   Driven by the `is-removing` class added in Step 4 at commit time;
   the existing `transition` on the icons animates the change. */
.SwipeableList-item.is-removing::before,
.SwipeableList-item.is-removing::after {
  scale: 0.5;
  opacity: 0;
}

/* Only show the icon on the *leading* side of the swipe; hide the
   trailing-side one. `data-swipe-direction` is set by JS in Step 4. */
.SwipeableList-item.is-activating[data-swipe-direction="left"]::after,
.SwipeableList-item.is-activating[data-swipe-direction="right"]::before {
  visibility: hidden;
}

/* Skip the icon pop for users who prefer reduced motion. */
@media (prefers-reduced-motion: reduce) {
  .SwipeableList-item.is-activating::before,
  .SwipeableList-item.is-activating::after {
    scale: 1;
  }
}

/* Forced colors replaces the action background with Canvas, which hides the
   white icon. Paint the icon shape in CanvasText instead so it stays visible. */
@media (forced-colors: active) {
  .SwipeableList-item.is-initialized::before,
  .SwipeableList-item.is-initialized::after {
    forced-color-adjust: none;
    background: CanvasText;
    mask: var(--action-icon) center / contain no-repeat;
  }
}
```

### Step 4: Detect the commit gesture with `IntersectionObserver`

Use `IntersectionObserver` rooted at the track, observing content. As the user swipes, content's intersection ratio with the track drops; use **two thresholds**:

- `activateThreshold`: high ratio (e.g. 0.8). Below this visible content, the user passes the visual activate point. Toggle the icon-pop affordance.
- `commitThreshold`: low ratio (e.g. 0.2). Below this visible content, the user has committed. Start removal **immediately**; do not wait for snap to settle. 

This step also handles:

- **Lazy per-item setup**: one outer viewport `IntersectionObserver` starts and stops inner swipe observers. Items wire on first scroll into view; off-screen items pause. This bounds active observers and avoids reading layout values (e.g. `clientWidth`) early.
- **Dynamic items**: a `MutationObserver` on `<ul>` registers new items (initial render, infinite scroll, server push) with the outer observer.
- **Action buttons**: click (or Enter) on an action button runs the same `commit` as its swipe. Both paths share focus move, announcement, and removal animation. Swipes reveal color and icon by scrolling; buttons do not.```js
// Per-item handles. Populated when an item is first lazily wired up; read by
// the outer viewport observer to start/stop the inner observer as items enter
// and leave the viewport.
const swipeObservers = new WeakMap();

// Outer observer: drives the entire swipe lifecycle off viewport visibility.
// On first entry, lazily wires the item up (`setupItem` reads layout-dependent
// values like `clientWidth`, which return 0 until the item is rendered). After
// setup, starts the inner observer. On exit, stops the inner observer so
// offscreen items don't track scroll positions.
const viewportObserver = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    const item = entry.target;
    if (entry.isIntersecting) {
      const handle = swipeObservers.get(item) ?? setupItem(item);
      handle.observer.observe(handle.content);
    } else {
      const handle = swipeObservers.get(item);
      if (handle) handle.observer.unobserve(handle.content);
    }
  }
});

function setupItem(item) {
  const track = item.querySelector('.SwipeableList-track');
  const content = track.querySelector('.SwipeableList-content');

  // Upgrade the row into "swipeable" mode. This is the gate for all the CSS
  // from Steps 2 and 3 (the track becomes a snap container, the action icons
  // appear). Done *before* the inner observer is attached so the snap
  // container exists by the time intersection callbacks can fire.
  item.classList.add('is-initialized');

  // Tunable thresholds. `activateThreshold` is the visual feedback point
  // (icon pops). `commitThreshold` is the point of no return: once the
  // content is past this point of being off-screen, we commit even if the
  // user releases mid-gesture and the track snaps back. A low value (~0.2)
  // commits before the snap settles, so the remove animation can start
  // during the swipe.
  const activateThreshold = 0.8;
  const commitThreshold = 0.2;

  // One inner observer per item, rooted at the track. Vertical scrolling of
  // the outer list moves root and target together, so the callback only fires
  // for the horizontal swipe.
  const observer = new IntersectionObserver((entries, observer) => {
    const entry = entries.at(-1);
    const ratio = entry.intersectionRatio;

    // Direction the user is swiping toward. A positive offset from the
    // track's left edge means the content has been pulled right (left
    // spacer revealed), so the leading icon is on the left.
    const direction = (entry.boundingClientRect.x - entry.rootBounds.x) > 0
      ? 'left'
      : 'right';

    if (ratio < commitThreshold) {
      // The IO entry's boundingClientRect is the last reliable measurement
      // before the animation starts; reuse it for both the pre-collapse
      // height and the slide-off translate distance.
      commit(direction, entry);
      return;
    }

    // Scale up the leading icon while the content is past the activate
    // point; restore it at rest.
    item.classList.toggle('is-activating', ratio < activateThreshold);

    // Hold the previous direction at rest so the icon's exit animation
    // finishes on the side the user was swiping toward.
    if (entry.boundingClientRect.x !== entry.rootBounds.x) {
      item.dataset.swipeDirection = direction;
    }
  }, {
    root: track,
    threshold: [commitThreshold, activateThreshold],
  });

  // The swipe and the action buttons all commit through here, so they share
  // one removal path. The guard stops a second swipe or click from removing
  // the row twice.
  function commit(direction, entry) {
    if (item.classList.contains('is-removing')) return;
    removeItem(item, content, direction, entry);
    viewportObserver.unobserve(item);
    observer.disconnect();
  }

  // Return the handle without starting observation; the outer viewport observer
  // calls `observer.observe(content)` once the item is in view.
  const handle = {observer, content, track, commit};
  swipeObservers.set(item, handle);
  return handle;
}

async function removeItem(item, content, direction, entry) {
  // Removing or inerting the row drops focus to <body> if focus is inside it,
  // so move focus to the next row first (or the previous row, or the list
  // heading when the list is now empty). Rows still collapsing are skipped.
  // Keep focus on the same kind of element: if the row itself had focus
  // (some browsers make the track a Tab stop even when it contains buttons),
  // focus the next row, so the larger row focus indicator appears where the
  // user expects it; otherwise focus the next row's first button.
  const list = item.parentElement;
  if (item.contains(document.activeElement)) {
    const rows = [...list.children].filter(
      (row) => row === item || !row.classList.contains('is-removing'),
    );
    const index = rows.indexOf(item);
    const next = rows[index + 1] ?? rows[index - 1];
    const listHeading = document.getElementById(list.getAttribute('aria-labelledby'));
    const firstButton = next?.querySelector('button');
    const target = document.activeElement.matches('.SwipeableList-track')
      ? next?.querySelector('.SwipeableList-track')
      : firstButton;
    (target ?? listHeading).focus();
    // Not every browser lets the track take focus; fall back to the button.
    if (target && document.activeElement !== target) (firstButton ?? listHeading).focus();
  }

  // A row disappearing isn't announced, so say which item was removed in
  // the page's role="status" element from Step 1.
  const label = item.querySelector('.SwipeableList-label').textContent;
  document.querySelector('.SwipeableList-status').textContent = `${label} removed`;

  // Sliding the row off-screen is large movement, so skip it for users who
  // prefer reduced motion and keep a shorter collapse instead.
  // (150ms and 300ms are example durations.)
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const opts = { duration: reduce ? 150 : 300, easing: 'ease', fill: 'forwards' };

  const rect = entry.boundingClientRect;
  // Content's pixel offset from the track's left edge.
  const x = rect.x - entry.rootBounds.x;
  // Pixel distance the content needs to travel to be fully out of view.
  const translate = direction === 'left'
    ? rect.width - x
    : -(x + rect.width);

  // Use a combination of CSS transitions (for declarative styles) and
  // WAAPI animations (for computed values) to remove the element,
  // then await the completion of all of them.
  // Note: the content translate animation is important because the
  // height-collapse animation can otherwise finish before the browser's
  // smooth scroll-snap has scrolled the content fully off-screen.
  item.classList.add('is-removing');
  item.animate([{ height: `${rect.height}px` }, { height: '0px' }], opts);
  if (!reduce) content.animate([{ translate: `${translate}px` }], opts);
  await Promise.allSettled(
    item.getAnimations({ subtree: true }).map((a) => a.finished),
  );

  // Safari has a scroll-latching bug: removing the node while the swipe
  // gesture's momentum is still resolving causes the next item (which
  // slides up into this one's place) to inherit the scroll and
  // immediately scroll itself off-screen. Detect Safari via
  // `GestureEvent` (a Safari-only API) and defer the actual DOM removal
  // until the gesture has fully settled. The 5s delay is conservative;
  // anything longer than the momentum tail is fine. Mark the row inert
  // so it can't be interacted with during the delay.
  if (globalThis.GestureEvent) {
    item.inert = true;
    setTimeout(() => item.remove(), 5000);
  } else {
    item.remove();
  }
}

function setupList(list) {
  // Observe items already in the list.
  for (const item of list.children) {
    if (item.matches('.SwipeableList-item')) {
      viewportObserver.observe(item);
    }
  }

  // Pick up items added later (initial render after data loads, infinite
  // scroll, server push). Removals don't need MutationObserver handling —
  // `commit()` above already unobserves the item before removing it from the
  // DOM.
  new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node.nodeType === Node.ELEMENT_NODE &&
            node.matches('.SwipeableList-item')) {
          viewportObserver.observe(node);
        }
      }
    }
  }).observe(list, { childList: true });

  // Delegate from the list so items added later work too. A keyboard user can
  // reach a button before its row has scrolled into view, so set the item up
  // on demand.
  list.addEventListener('click', (event) => {
    const button = event.target.closest('.SwipeableList-action');
    const item = button?.closest('.SwipeableList-item');
    if (!item) return;
    const handle = swipeObservers.get(item) ?? setupItem(item);
    // Commit in the direction of the swipe this button stands in for, passing
    // the same measurements an IntersectionObserver entry carries.
    handle.commit(button.dataset.direction, {
      boundingClientRect: handle.content.getBoundingClientRect(),
      rootBounds: handle.track.getBoundingClientRect(),
    });
  });
}

document.querySelectorAll('.SwipeableList').forEach(setupList);
```

### Step 5: Use the action and label that fits your use case

For other variants, change only visuals and the commit handler body:

- **Archive**: green/blue background, archive icon, move item to an archive list instead of removing it.
- **Mark as read**: subdued background, checkmark icon, update state and re-render (or remove `.unread`).
- **Snooze**: blue background, clock icon, hide until a chosen time.

Scroll, snap, and observation mechanics do not change.

#### Different actions per swipe direction

A row can expose **two actions**: one per swipe direction (e.g. "archive" on right, "delete" on left), as in native mail apps. Scroll, snap, and commit detection do not change; only the commit action changes.

In Step 4, `commit` calls `removeItem(...)`. For two actions, choose the handler by `direction`, and give each action a button whose `data-direction` matches its swipe (Step 1):```js
function commit(direction, entry) {
  if (item.classList.contains('is-removing')) return;
  const handler = direction === 'left' ? archiveItem : removeItem;
  handler(item, content, direction, entry);
  viewportObserver.unobserve(item);
  observer.disconnect();
}
```

`removeItem` is named for removal, but is generic: collapse row height, slide content off-screen, then drop the node. It also works for archive, mark-as-read, or snooze. If handlers remove nothing (e.g. both move the item elsewhere), rename it to something neutral like `dismissItem`.

To distinguish actions visually, hoist a color and icon per direction onto the list item, then paint the track with a split gradient and pseudo-element icons from those variables.```css
.SwipeableList-item {
  /* Action color + icon per swipe direction. `--left-*` is revealed
     when the user swipes RIGHT (e.g., archive); `--right-*` is revealed
     when the user swipes LEFT (e.g., delete). */
  --left-action-color: hsl(140 50% 40%);
  --left-action-icon: url("…archive svg…");
  --right-action-color: hsl(0 65% 50%);
  --right-action-icon: url("…trash svg…");
}

.SwipeableList-item.is-initialized .SwipeableList-track {
  /* Split reveal: left half of the scrollable area gets the left-action
     color, right half gets the right-action color. `background-attachment:
     local` makes the gradient's positioning area the scrollable area
     (3x the visible width), so the default size fills it and the 50% hard
     stop lines up exactly with the midpoint of the resting content column.
     The track's color also stays continuous behind the content as it
     translates off, so the leading-direction color shows the whole way. */
  background-image: linear-gradient(
    to right,
    var(--left-action-color) 50%,
    var(--right-action-color) 50%
  );
  background-attachment: local;
}

/* Per-side icons read from the same variables. */
.SwipeableList-item.is-initialized::before { background-image: var(--left-action-icon); }
.SwipeableList-item.is-initialized::after  { background-image: var(--right-action-icon); }
```

With this setup, spacers no longer need `background-color`; the track gradient handles the reveal. Drop the `background-color` rule on `.SwipeableList-track::before, ::after` from Step 2 for this variant.

## Best practices and pitfalls

- DO use `mandatory` snap, not `proximity`: `proximity` can rest the row partly scrolled with the action background half-visible.
- DO set `overscroll-behavior-x: none` on the track; otherwise an over-swipe can trigger browser back-navigation on iOS/Android.
- DO commit at a threshold *before* snap settles (e.g. `commitThreshold ≈ 0.2`), not only when content is fully off-screen. The animation starts during the gesture and feels more responsive.
- DO drive per-item setup from an outer viewport `IntersectionObserver`, not at page load. This avoids reading layout-dependent values (`clientWidth`, etc.) before render and bounds active observers to visible items.
- DO use a `MutationObserver` on the list for dynamic items (initial render after data loads, infinite scroll, server push); otherwise appended items are not wired.
- DO NOT use `pointerdown`/`pointermove`/`pointerup` for a manual transform; you lose momentum, snap-back, and keyboard scrolling from native scrolling.
- DO confirm destructive actions when appropriate. For "remove", consider an undo toast after the swipe. Announce the result (e.g. "Item One removed") in a `role="status"` element already in the page; screen readers announce only changes to existing live regions.

## Accessibility considerations

To meet WCAG 2.5.1 Pointer Gestures, functionality must not rely solely on swiping. Visible buttons are an accessible alternative, especially for voice control users. Make each button at least 24×24 CSS pixels (WCAG 2.5.8 Target Size (Minimum)), name it after the item it acts on, and make it keyboard-focusable and operable. When a row contains a button, do not add `tabindex` to the track: arrow keys on a focused track commit with no confirmation.

Alternatively, meet WCAG 2.5.1 by providing the functionality elsewhere. For example, if an email app lets users swipe left to favorite an email and also offers a "Favorite email" button on the email, that suffices if keyboard-reachable and operable. For many repeated actions, this is less usable because the alternative takes more time. A long-press menu with the same actions is acceptable but less discoverable than visible buttons. If buttons appear only on hover or focus, also show them on tap.

## Fallback strategies

Scroll snap: Widely available (Baseline 2020-01-15). Chrome 69 (Sep 2018), Edge 79 (Jan 2020), Firefox 68 (Jul 2019), Safari 11 (Sep 2017).

Intersection observer: Widely available (Baseline 2019-03-25). Chrome 58 (Apr 2017), Edge 16 (Oct 2017), Firefox 55 (Aug 2017), Safari 12.1 (Mar 2019), Safari iOS 12.2 (Mar 2019).

MutationObserver: Widely available (Baseline 2015-07-29). Chrome 26 (Mar 2013), Edge 12 (Jul 2015), Firefox 14 (Jul 2012), Safari 7 (Oct 2013).

Resize observer: Widely available (Baseline 2020-07-28). Chrome 64 (Jan 2018), Edge 79 (Jan 2020), Firefox 69 (Sep 2019), Safari 13.1 (Mar 2020), Safari iOS 13.4 (Mar 2020).

Web animations: Widely available (Baseline 2020-09-16). Chrome 84 (Jul 2020), Edge 84 (Jul 2020), Firefox 75 (Apr 2020), Safari 14 (Sep 2020).



### Fallback for `overscroll-behavior`

overscroll-behavior: Limited availability. Chrome 144 (Jan 2026), Edge 144 (Jan 2026), Firefox 150 (Apr 2026). Unsupported: Safari.

The track is always horizontally scrollable (three full-width columns in a 100%-width container), so the property is consistent and contains the gesture.

### Fallback for `scrollbar-width`

scrollbar-width: Newly available (Baseline 2024-12-11). Chrome 121 (Jan 2024), Edge 121 (Jan 2024), Firefox 64 (Dec 2018), Safari 18.2 (Dec 2024).

Without `scrollbar-width`, the row still scrolls, snaps, detects commit, and removes correctly; it may show a horizontal scrollbar. For hidden scrollbars in older WebKit browsers, add a narrowly scoped `::-webkit-scrollbar { display: none; }` rule for the track.

### Fallback for `scroll-initial-target`

scroll-initial-target: Limited availability. Chrome 133 (Feb 2025), Edge 133 (Feb 2025). Unsupported: Firefox, Safari.

Without `scroll-initial-target`, scroll the track to content programmatically in `setupItem`. Detect with `CSS.supports`:```js
// Hoist the feature detect so the conditional `ResizeObserver` below can be
// skipped entirely when the property is supported.
const needsScrollWorkaround = !CSS.supports('scroll-initial-target', 'nearest');

function setupItem(item) {
  // ...existing setup from Step 4...

  if (needsScrollWorkaround) {
    track.scrollLeft = track.clientWidth;
  }

  // ...attach the inner IntersectionObserver, etc.
}
```

**Call ordering matters.** The programmatic scroll MUST run:

1. **AFTER** `.is-initialized` is added. The class makes the track a scroll container; `scrollLeft` on a non-scrollable element does nothing.
2. **BEFORE** the inner `IntersectionObserver` from Step 4 is attached. Otherwise the browser treats the initial scroll past the left spacer as a "swipe" and fires commit immediately.

The outer viewport observer (Step 4) runs `setupItem` after render, so `track.clientWidth` is real, not `0`.

Some browsers (notably Safari) reset snap-container scroll on track resize (URL-bar show/hide, viewport resize, container queries, etc.). Use a `ResizeObserver` on each track to re-apply scroll, gated by the same `CSS.supports` check. With `scroll-initial-target`, the browser restores scroll on resize itself.```js
const trackResizeObserver = needsScrollWorkaround
  ? new ResizeObserver((entries) => {
      for (const entry of entries) {
        entry.target.scrollLeft = entry.target.clientWidth;
      }
    })
  : null;

function setupItem(item) {
  // ...existing setup...

  if (needsScrollWorkaround) {
    track.scrollLeft = track.clientWidth;
    trackResizeObserver.observe(track);
  }

  // ...attach the inner IntersectionObserver, etc.
}
```

Unobserve the track before the row height animation in `removeItem`. Otherwise the height change re-triggers the resize callback during removal. Add this next to `viewportObserver.unobserve(item)` in `commit` (Step 4):

```js
function commit(direction, entry) {
  if (item.classList.contains('is-removing')) return;
  removeItem(item, content, direction, entry);
  viewportObserver.unobserve(item);
  if (needsScrollWorkaround) trackResizeObserver.unobserve(track);
  observer.disconnect();
}
```
