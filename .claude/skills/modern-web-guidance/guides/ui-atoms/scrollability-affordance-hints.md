# Scrollability Affordance Hints

## Overview

Scrollability hints show users region has more content in direction. They disappear at end of content. Two kinds exist:

- **Shadows** are drawn over scrollport edge, as if content were tucked under it. Show them with scroll-state container queries on pseudo-elements of scroller.
- **Fades** make content fade out at edge. Draw them with mask on scroller, driven by scroll-driven animation.

Both need no scroll listeners and no extra markup elements.

## Choosing between a shadow and a fade

Use **fade** when:
- Scroller scrolls horizontally through row of items (tabs, chips, carousels). Items cut off by fade read as "more of same".
- Background is not solid color (gradients, images, translucent surfaces). Mask makes content transparent instead of painting over it, so it works on any background.
- Scroller has no visible boundary. Fade needs no edge to tuck content under.

Use **shadow** when:
- Content must stay legible right to edge (long text, tables, forms). Fade makes edge content hard to read.
- Scroller is bounded by fixed chrome, e.g. dialog header/footer or table sticky header. Shadow makes chrome look raised above content.

If neither applies, default to shadow for vertical scrollers and fade for horizontal ones.

## Shadows

### 1. Make the scroller a scroll-state container

```css
.scroller {
  overflow-y: auto;
  container-type: scroll-state;
}
```

### 2. Draw the shadows with `::before` and `::after`

DO NOT add indicator elements to markup. Scroller's own `::before` and `::after` are its first and last children, so `position: sticky` keeps them at scrollport edges. Their negative margins cancel their height, so they take no space.

```css
.scroller::before,
.scroller::after {
  content: "";
  display: block;
  position: sticky;
  /* Example value: how far the shadow reaches into the content */
  block-size: .75rem;
  /* Paint above positioned content */
  z-index: 1;
  /* Let clicks through to the content underneath */
  pointer-events: none;
  opacity: 0;
  transition: opacity .2s;
}

/* Radial, so the shadow curves and tapers off at the sides. Keep it subtle: it should not compete with the content. */
.scroller::before {
  inset-block-start: 0;
  margin-block-end: -.75rem;
  background: radial-gradient(farthest-side at 50% 0, rgb(0 0 0 / .15), transparent);
}

.scroller::after {
  inset-block-end: 0;
  margin-block-start: -.75rem;
  background: radial-gradient(farthest-side at 50% 100%, rgb(0 0 0 / .15), transparent);
}
```

Pseudo-elements take part in scroller layout even while hidden. This works best with block layout, or single-column grid or flex column layout.

### 3. Show each shadow when there is content beyond its edge

Pseudo-elements can query their originating element, so scroller's `::before` and `::after` respond to its scroll state.

```css
@container scroll-state(scrollable: block-start) {
  .scroller::before {
    opacity: 1;
  }
}

@container scroll-state(scrollable: block-end) {
  .scroller::after {
    opacity: 1;
  }
}
```

## Fades

Fade content with mask on scroller itself: opaque layer minus gradient band at each end. Masking only bands keeps everything else visible, including focus outline on scroller, which single gradient clipped to border box would hide. Animate each band size with scroll-driven animation on scroller's own scroll position: each fade grows from 0 as user scrolls away from end, and shrinks to 0 at other end. When content fits, scroll timeline is inactive and there is no fade.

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

- MANDATORY: Register `--fade-start` and `--fade-end` with `@property`. Unregistered custom properties don't interpolate, so fades jump.
- Set `scroll-padding-inline` (or `scroll-padding-block`) to fade size if scroller uses scroll snapping or contains focusable items, so snapped and focused items never stop inside fade.
- For vertical scrollers, use `to bottom`, put bands at `0 0` and `0 100%` with sizes `100% var(--fade-start)` and `100% var(--fade-end)`, and use `scroll(self block)` and `overflow-y`.
- For right-to-left content, flip `--fade-dir` and swap band positions, as in `:dir(rtl)` rule above. Scroll timeline follows writing direction, but gradient directions and mask positions are physical.

## Accessibility considerations

Scrollability affordance hints supplement existing browser behavior and help people notice larger scrollable regions. These hints are supplemental and secondary to primary hint (default scrollbar, or sufficiently contrasting custom scrollbar), so they don't need specific contrast threshold. If author removes scrollbar (not recommended for many usability reasons), hint must have 3:1 contrast ratio against any immediately adjacent colors to meet WCAG success criterion 1.4.11 Non-text Contrast, so people can easily determine scrolling is possible.

## Fallback strategies

Hints are enhancement: scroller still works without them. If your Baseline target lacks features below, omitting hints is acceptable when scrollbar is visible. If scrollbar is hidden, hints are only cue region scrolls, so MUST use fallback.

### Fallbacks & browser support for scroll-state container queries

Support for Container scroll-state queries: Limited availability.
Supported by: Chrome 144 (Jan 2026) and Edge 144 (Jan 2026).
Unsupported in: Firefox and Safari.

Without scroll-state queries, shadows stay hidden. Show them with scroll-driven animation instead, which has broader support. Pseudo-elements sit inside scroller, so `scroll()` uses it as their timeline. Each shadow fades in over first few pixels of scrolling away from its edge instead of toggling.

```css
@supports not (container-type: scroll-state) {
  .scroller::before,
  .scroller::after {
    animation: show-shadow linear both;
    animation-timeline: scroll();
  }

  .scroller::before {
    /* Example value: how much scrolling it takes to fully show the shadow */
    animation-range: 0 2rem;
  }

  .scroller::after {
    animation-direction: reverse;
    animation-range: calc(100% - 2rem) 100%;
  }
}

@keyframes show-shadow {
  to {
    opacity: 1;
  }
}
```

When content fits, scroll timeline is inactive, so neither shadow shows. If your Baseline target lacks scroll-driven animations, use last-resort fallback below.

### Fallbacks & browser support for scroll-driven animations

Baseline for Scroll-driven animations: Newly available since 2026-10-27.
Supported by: Chrome 115 (Jul 2023), Edge 115 (Jul 2023), Firefox 159 (Oct 2026), and Safari 26 (Sep 2025).

Without scroll-driven animations, fades never show, and shadows don't show if scroll-state queries are unsupported. Use one last-resort fallback.

#### Shadows on a solid background: background attachment

If scroller has solid background color, draw shadows with backgrounds instead. This works in every browser and needs no JavaScript.
Each shadow is `scroll` background, which stays at scrollport edge.
Each shadow has cover: `local` background in scroller's own color, which scrolls with content.
At either end of content, its cover sits on top of its shadow and hides it. When user scrolls away from end, cover moves away and shadow shows.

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

Shadows paint behind content, so content with its own opaque background hides them. Then use `IntersectionObserver` fallback below.

#### Fades, or shadows on any background: `IntersectionObserver`

Use `IntersectionObserver` to mark which edges have more content, and show hints from those attributes. Observe scroller's first and last children, with scroller as root and `threshold: 1`: child not fully visible means more content exists beyond it.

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

If single child can be larger than scroller (e.g. one long article), it is never fully visible, so this always shows both hints. Observe sentinels instead: empty elements script adds at each end of scroller. Out-of-view sentinel means more content exists beyond it.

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
