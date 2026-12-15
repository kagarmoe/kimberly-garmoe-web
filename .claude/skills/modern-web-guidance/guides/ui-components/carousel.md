# Build a carousel

Build a carousel for a finite set of related items. Use native scrolling and CSS scroll snap as the foundation. Add HTML previous/next and marker controls with a small script for wiring and status updates. Content and basic scrolling stay usable without JavaScript.

## Structure and accessibility

- Use a named `region` with `aria-roledescription="carousel"` for a meaningful page section. Give each slide `role="group"`, `aria-roledescription="slide"`, and `aria-label` with its position (e.g. `aria-label="2 of 4"`). Write labels in localized markup; regenerate from the same localized strings if slides change at runtime. Position is original sequence place, not current visual position. Keep slide content available to assistive technology.
- Give every control an accessible name: a native `<button>` with text or `aria-label`, not an unlabeled chevron.
- Announce the current slide in a visually hidden polite status region after scrolling settles. Update it whenever the visible slide changes via buttons, markers, or direct scrolling, so assistive technology gets feedback.
- Where possible, give interactive elements 24 by 24 CSS pixel targets for slide navigation. Space undersized elements so a 24px centered circle does not overlap neighbors. Extend the target slightly past the visible shape with padding, a pseudo-element, or a thin transparent border (`background-clip: padding-box` keeps fill visible), leaving the rest to a gap. Do not rely on wide gaps or make the invisible area so large that distant clicks activate it. Meets WCAG 2.5.8.
- Give controls sufficient contrast. Non-text elements need at least 3:1 contrast with adjacent colors (WCAG 1.4.11 Non-text Contrast).
- When a previous/next control disables and loses focus, redirect focus elsewhere, such as the opposite control (e.g. move focus to "Next" if previous disables with focus, or to "Previous" if next disables with focus).
- The active slide's control must not show active state through color alone (WCAG 1.4.1 Use of Color). Add another affordance, such as outline or larger height/width.

## Scrolling and controls

- Make the track natively scrollable and snap slides on its scrolling axis. Horizontal carousels use a row and inline axis; vertical carousels use a column and block axis.
- Set `overscroll-behavior` to `contain` on the track's scrolling axis (`overscroll-behavior-x` horizontal, `overscroll-behavior-y` vertical). A scroll at a track end stays on the carousel instead of scrolling the page or starting back/forward swipe, making repeated end swipes smoother. Do not use the `overscroll-behavior` shorthand: it also contains the other axis, which can stop page scrolling while the pointer is over the carousel.
- Use HTML `<button>` for previous/next controls and one marker button per slide for direct navigation, in every browser. Do not use `::scroll-button()` or `::scroll-marker` for now.

- Keep controls visible, operable, and clearly focused with `:focus-visible`. Loop previous/next continuously from last to first and back by default with at least three slides (see Looping); disable ends only for requested finite navigation. Preserve native keyboard behavior. Do not intercept keys from links, form fields, or buttons. Add custom keys only for a defined need, and avoid overriding nested controls.

## Related patterns

- For active slide styling, see `carousel-snap-highlights` (via `npx -y modern-web-guidance@latest retrieve "carousel-snap-highlights"`).
- For a continuous progress indicator instead of markers, see `scroll-progress-indicator` (via `npx -y modern-web-guidance@latest retrieve "scroll-progress-indicator"`).
- For scroll-driven slide effects, see `carousel-slide-effects` (via `npx -y modern-web-guidance@latest retrieve "carousel-slide-effects"`).
- For syncing other UI with snap events, see `scroll-snap-state-sync` (via `npx -y modern-web-guidance@latest retrieve "scroll-snap-state-sync"`).

## Example: horizontal carousel

This example uses full-width horizontal slides. Adapt sizing for a peek layout or use the block axis for vertical. Give each marker a name identifying its destination. CSS below shows only easy-to-miss parts; prose covers the rest. Adapt dimensions, spacing, and colors to the design.

```html
<section class="carousel" aria-roledescription="carousel" aria-label="Featured products">
  <div class="carousel-controls">
    <button type="button" data-direction="previous">Previous slide</button>
    <button type="button" data-direction="next">Next slide</button>
  </div>

  <div class="carousel-track" tabindex="0" role="group" aria-label="Slides">
    <div role="group" aria-roledescription="slide" aria-label="1 of 3"
        data-marker-name="Go to slide 1">
      <h3>Product one</h3>
    </div>
    <div role="group" aria-roledescription="slide" aria-label="2 of 3"
        data-marker-name="Go to slide 2">
      <h3>Product two</h3>
    </div>
    <div role="group" aria-roledescription="slide" aria-label="3 of 3"
        data-marker-name="Go to slide 3">
      <h3>Product three</h3>
    </div>
  </div>

  <p class="visually-hidden" role="status" aria-live="polite"></p>

  <nav class="carousel-markers" aria-label="Choose a slide"></nav>
</section>
```

### Track and snapping

The track is a flex row on the inline scroll axis that snaps to slides. Each slide fills the track and snaps to center.

```css
.carousel-track {
  display: flex;
  gap: 1rem; /* example value */
  overflow-x: auto;
  /* mandatory so the track always rests on a slide, which the settled-scroll status relies on */
  scroll-snap-type: x mandatory;
  /* keep a scroll that reaches either end on the carousel; only the scrolling axis, so the page still scrolls the other way */
  overscroll-behavior-x: contain;
}

.carousel-track > * {
  flex: 0 0 100%; /* one slide per view; use a smaller basis for a peek layout */
  scroll-snap-align: center;
}
```

### Controls

Position Previous and Next over the track start/end edges: a `position: absolute` container with `z-index` so slides do not cover them, `pointer-events: none` on the container, and `pointer-events: auto` on buttons so the track stays scrollable between them. Build marker buttons from `data-marker-name` values; style the active one with `[aria-current="true"]`.

```css
.carousel-markers button[aria-current="true"] {
  background: #0a5; /* example color; any clear contrast with the other markers works */
}
```

### Supporting styles

Write these to fit the design:

- Style markers as dots in a centered flex row with a gap, using the pointer cursor.
- Show a clear `:focus-visible` outline on control and marker buttons.
- Set `touch-action: manipulation` on track and control buttons so quick taps do not trigger double-tap zoom on touch devices.
- Keep the status region visually hidden without removing it from the accessibility tree.
- Enable `scroll-behavior: smooth` on the track only inside `@media (prefers-reduced-motion: no-preference)`.

## Fallback strategies

The controls are plain HTML. Fallbacks cover only platform features the script and CSS rely on. Scrolling and snap stay native; a small script adds control behavior and status.

### Scrolling and completion

Baseline status for scroll-behavior: Widely available. It's been Baseline since 2022-03-14.
Supported by: Chrome 61 (Sep 2017), Edge 79 (Jan 2020), Firefox 36 (Feb 2015), and Safari 15.4 (Mar 2022).

Smooth scrolling is optional; the example enables it only without reduced-motion preference.

Browser support for overscroll-behavior: Limited availability.
Supported by: Chrome 144 (Jan 2026), Edge 144 (Jan 2026), and Firefox 150 (Apr 2026).
Unsupported in: Safari.

Containing overscroll is progressive enhancement needing no fallback. Without support, a scroll at a track end can scroll the page or start swipe navigation; the carousel still works.

Baseline status for scrollend: Newly available. It's been Baseline since 2025-12-12.
Supported by: Chrome 114 (May 2023), Edge 114 (Jun 2023), Firefox 109 (Jan 2023), and Safari 26.2 (Dec 2025).

If `scrollend` is unavailable, use a debounced `scroll` listener for the settled-scroll handler. Run initial marker, button, and parking sync once on load. Leave the polite status empty until user scrolling settles so page load is uninterrupted.

Browser support for Scroll snap events: Limited availability.
Supported by: Chrome 129 (Sep 2024) and Edge 129 (Sep 2024).
Unsupported in: Firefox and Safari.

The carousel does not depend on snap events. If unavailable, use settled-scroll tracking for status; use `scrollsnapchange` only when other UI must follow the browser-selected snap target.

### Scroll snap

Baseline status for Scroll snap: Widely available. It's been Baseline since 2020-01-15.
Supported by: Chrome 69 (Sep 2018), Edge 79 (Jan 2020), Firefox 68 (Jul 2019), and Safari 11 (Sep 2017).

The track stays natively scrollable with touch, pointer, and keyboard input. JavaScript adds control behavior and announcements without replacing scrolling. Put the script in `<script type="module">` so it runs after parsing.

### Looping

Baseline status for sibling-count() and sibling-index(): Newly available. It's been Baseline since 2026-08-18.
Supported by: Chrome 138 (Jun 2025), Edge 138 (Jun 2025), Firefox 154 (Aug 2026), and Safari 26.2 (Dec 2025).

If `sibling-count()` is unsupported, the script supplies the slide count so looping still works. Set `--children-count` on the track only when `CSS.supports("order: sibling-count()")` is false. Read it in CSS as `var(--children-count, sibling-count())` instead of `sibling-count()`.
Supporting browsers never get the property and keep counting natively.
Do not wrap parking rules in `@supports`.

```css
.carousel-track > :first-child {
  /* --children-count is only set where sibling-count() is unsupported */
  order: clamp(0, var(--current) - (var(--children-count, sibling-count()) - 3), 1);
}
```

```js
if (!CSS.supports("order: sibling-count()")) {
  track.style.setProperty("--children-count", track.children.length);
}
```

If content is not static, update the property when slides are added or removed (e.g. via `MutationObserver`).

### Scroll-driven effects

Baseline status for Scroll-driven animations: Newly available. It's been Baseline since 2026-10-27.
Supported by: Chrome 115 (Jul 2023), Edge 115 (Jul 2023), Firefox 159 (Oct 2026), and Safari 26 (Sep 2025).

Treat slide effects as optional enhancements inside `@media (prefers-reduced-motion: no-preference)`. Navigation and current-slide feedback must not depend on them.

## Controls and status updates

Throttle active marker updates to one per animation frame during scrolling so dots track the visible slide. Announce and update button state after scrolling settles. Measure only the carousel's scrolling axis.

Write a small script adapting to your markup for these requirements:

- **Wire the HTML controls.** On Previous/Next click, find the current slide from track scroll position along the scrolling axis. Scroll to the adjacent slide's snap position in visual order (not DOM order when looping), e.g. `track.scrollBy()` using that slide's offset from track center. Do not scroll by fixed viewport width, keep a separate index that can drift from real scroll position, or use `scrollIntoView()` without limiting it to the track (which can scroll the page). Create one named marker button per slide that scrolls to it. Keep Previous and Next before the track in DOM order.
- **Track the current slide** along the carousel's scrolling axis for horizontal or vertical layouts.
- **Update the active marker live.** In a `scroll` listener throttled with `requestAnimationFrame`, compute the nearest slide and set its marker `aria-current="true"` immediately; also set it from the pending target on marker or Previous/Next clicks so dots change on decision, not movement. Skip unchanged writes. Skip the listener while a click or key press has a pending target; recomputing every frame during scripted smooth scroll makes Safari stutter.
- **Update the rest after scrolling settles**, from one handler driven by settled scroll position. Update buttons' disabled state (and slide parking when looping). Announce "Slide N of M" in the status region only when the settled slide changes, keeping initial load and compensating park scrolls silent. Controls only scroll; they never update state directly.
- **Settle on `scrollend`**, using a debounced `scroll` listener only where unsupported. Do not run two settle handlers. Do not reorder or re-scroll the track (e.g. parking) while a scroll is in flight, because that cancels it. Exception: a marker click when looping, whose own scroll replaces the one in flight (see Looping).
- **Resolve clicks from a pending target.** Rapid previous/next clicks build on the slide already being scrolled to, not the nearest; clear the target when scrolling settles. Ignore a `scrollend` after the next scroll started: acting on it (e.g. parking) cancels that scroll. Also ignore a settle at the exact position where a scroll to another slide was just requested: it belongs to an earlier scroll (e.g. compensating), and the requested scroll has yet to move.
- **Respect reduced motion** for any smooth scrolling.

## Looping (continuous navigation)

Keep the track endless instead of disabling ends, unless fewer than three slides or finite navigation is requested. Do not clone or move slides in DOM: that conflicts with frameworks and duplicates content for assistive technology. Instead, park an end slide beside the current one with CSS `order` only at or one step from that end, so buttons never disable mid-scroll. Only first and last slides get `order`. A short carousel can park at every position (4 slides always; 3 slides both ends at the middle); DOM order stays unchanged only more than one step from both ends, needing 5+ slides.

- Keep `--current` on the track: zero-based current slide index. Give it no CSS default: while undefined, `order` falls back to 0, no slide parks, and the carousel starts on the first slide without JavaScript; the script sets it on load. Park the last slide before the first (`order: -1`) when `--current` is `0` or `1`; park the first after the last (`order: 1`) when `--current` is the last or second-to-last index. Set `order` only on first and last slides (`:first-child`, `:last-child`). `sibling-count()` finds the last indexes. These formulas are easy to get wrong.
- When scrolling settles, update `--current` from scroll position. If parking changes, measure current slide offset on the scrolling axis before and after, then instantly scroll the difference in the same task. Turn scroll snapping off (`scroll-snap-type: none`) around the reorder and compensating scroll, then restore it; some browsers otherwise re-snap and keep scrolling. Lock overflow on the scrolling axis (`overflow-x: hidden`, or `overflow-y: hidden` for vertical) for that step and restore it two animation frames later; Safari on iOS otherwise paints the reordered layout for a frame before the compensating scroll lands (flicker). Restoring immediately breaks looping; keep the delay. This also applies when releasing a parked slide after leaving an end slide.
- Markers must scroll in sequence order. A parked end slide sits opposite its sequence place, so a direct scroll goes the short way round (from first slide, last slide's marker scrolls back one step). On a marker click for any non-current slide, set `--current` to `initial` before scrolling so all slides return to DOM order. Use the same measured, compensated step as parking, without the overflow lock (Safari does not start a scroll on a locked track). The settle handler then resets `--current`, re-parking. Do not do this for previous/next navigation, which must reach the parked slide to wrap. While in DOM order, an end slide has no neighbor to wrap to, so hold a Previous/Next click during the trip and replay it when scrolling settles and slides re-park; skip the overflow lock for that step too.
- Looping needs at least three slides. Compensation is measured, so slides may differ in size.
- Previous/next controls and status calculation use visual order, not DOM sibling order. Per-slide labels ("2 of 4") and status use each slide's original index, unchanged when slides park. Do not renumber slides when `--current` changes.
- Keep `scroll-behavior: smooth` inside `prefers-reduced-motion: no-preference` for user navigation; only the compensating scroll is instant.

```css
/* The first slide parks after the last while --current is the last or second-to-last index. */
.carousel-track > :first-child {
  order: clamp(0, var(--current) - (sibling-count() - 3), 1);
}

/* The last slide parks before the first while --current is 0 or 1. */
.carousel-track > :last-child {
  order: calc(-1 * clamp(0, 2 - var(--current), 1));
}
```

Parking changes only visual order; DOM order stays reading and focus order; no slide is inert or aria-hidden.
