# Skeleton loading pattern

Skeleton is simplified loading placeholder. It reduces perceived wait and layout shift.

Style real semantic elements in place; do not insert placeholder `<div>`s. One container hook (`aria-busy="true"`, scoped by class such as `.skeleton`) treats each type differently: text becomes rounded bars; media and avatars, solid blocks; buttons, inputs and chips keep their shape and take fill. Markup stays unchanged; items may be empty or hold real text.

`clip-path` with `shape()` draws text bars. Each bar is one closed subpath of one `shape()`, giving rounded ends and variable lengths, unlike `text-decoration` and gradient tricks.

For indeterminate activity with unknown layout, see `spinner` (via `npx -y modern-web-guidance@latest retrieve "spinner"`). For determinate loading, see `progress` (via `npx -y modern-web-guidance@latest retrieve "progress"`).

## 1. Loading state

MANDATORY: Put `aria-busy="true"` on container and scope all skeleton styles to it; removing it restores real content.

```html
<!-- Announce loading once; hide the placeholders from assistive tech.
     The status element is empty here and stays on the page; script sets its text. -->
<p class="loading-status" role="status"></p>
<section class="cards skeleton" aria-busy="true" inert aria-hidden="true">
  <article>
    <img src="/images/launch-event.jpg" alt="Crowd at the product launch event" width="160" height="100">
    <h2></h2>
    <p></p>
    <a href="/more"></a>
    <button type="button">Subscribe</button>
  </article>
</section>
```

- `inert` blocks interaction. `aria-hidden="true"` stops screen readers reading stale or empty text. Visually hidden `role="status"` gives one generic announcement.
- MANDATORY: Keep status element empty on page before skeleton appears; set its text afterward. Live regions announce changes only, not text arriving with element. Use one status element per independently loading area, outside its skeleton container to survive toggle.
- DO NOT depend on `<figure>` or markup existing only for skeleton.
- On load end, toggle `aria-busy`, `inert` and `aria-hidden` together and clear status text so stale text is not read later.
- Announce repeats: VoiceOver skips message identical to previous one from same region, even if emptied between. Track last message per status element; on repeat, append no-break space (`\u00A0`) to differ. Not read aloud.

```js
const status = document.querySelector('.loading-status');
let lastMessage = ''; // One per status element
// Set the text after the region exists; the 100ms delay is an example value
const startLoading = (message) => setTimeout(() => {
  if (message === lastMessage) message += '\u00A0'; // Differs from the last one, so VoiceOver announces it again
  lastMessage = message;
  status.textContent = message;
}, 100);
const finishLoading = () => { status.textContent = ''; };
```

## 2. Colors

Skeleton colors belong to surface. Define `--skeleton-tone` on container; derive from surface with `color-mix(in oklab, …)`: mix little text color into surface color so darker surfaces get darker skeletons. Derive lighter `--skeleton-highlight` same way for shimmer. Mix in `oklab`, not `srgb`, which blends unevenly. Use container's real background and text tokens.

MANDATORY: Handle forced colors. It replaces text and background colors, so transparent text would show and bar and block fills would vanish. Opt only placeholder elements out with `forced-color-adjust: none`, not container: property inherits, so container option keeps card borders and backgrounds in page colors and they almost vanish. Use helper system color for tone so placeholders follow user theme.

```css
@media (forced-colors: active) {
  .skeleton[aria-busy="true"] {
    --skeleton-tone: GrayText;
    --skeleton-highlight: GrayText; /* Same as the tone, so there is no shimmer */
  }

  /* On the placeholders, not the container: the property inherits to the cards' borders */
  .skeleton[aria-busy="true"] :is(p, h2, li, a, input, button, img, video, canvas) {
    forced-color-adjust: none;
  }
}
```

## 3. Text

Text, standalone links and list items share one rule that hides content and applies fill. Each element sets bars in `--bars` custom property via small `--skeleton-bar()` CSS function, so headings, paragraphs and links differ in bar count and length, not rule. Links inside paragraph, list item or heading are not styled separately; they hide with surrounding text, so selector excludes them. `:where()` keeps specificity unchanged.

```css
/* One rounded bar. --i is the line index, --end is where the bar ends, --start offsets it.
   Reads --bar-height, --bar-gap and --bar-radius from the element it is used on. */
@function --skeleton-bar(--i <number>: 0, --end <length-percentage>: 100%, --start <length>: 0px) {
  --y: calc(var(--i) * (var(--bar-height) + var(--bar-gap)) + var(--bar-gap) / 2);
  result: move to calc(var(--start) + var(--bar-radius)) var(--y),
    hline to calc(var(--end) - var(--bar-radius)),
    arc to var(--end) calc(var(--y) + var(--bar-radius)) of var(--bar-radius) var(--bar-radius) cw,
    vline to calc(var(--y) + var(--bar-height) - var(--bar-radius)),
    arc to calc(var(--end) - var(--bar-radius)) calc(var(--y) + var(--bar-height)) of var(--bar-radius) var(--bar-radius) cw,
    hline to calc(var(--start) + var(--bar-radius)),
    arc to var(--start) calc(var(--y) + var(--bar-height) - var(--bar-radius)) of var(--bar-radius) var(--bar-radius) cw,
    vline to calc(var(--y) + var(--bar-radius)),
    arc to calc(var(--start) + var(--bar-radius)) var(--y) of var(--bar-radius) var(--bar-radius) cw,
    close;
}

.skeleton[aria-busy="true"] :is(p, h2, li, a:where(:not(:is(p, li, h1, h2, h3) a))) {
  /* Bar height follows the element's own glyphs, and the gap fills the rest of the line,
     so bars sit on the real line pitch for any font size or leading. No per-element overrides. */
  --bar-height: 1.25cap; /* Real text reads taller than its cap height alone */
  --bar-radius: calc(var(--bar-height) / 4); /* Half the height gives fully round ends */
  --bar-gap: calc(1lh - var(--bar-height));
  display: block;
  min-block-size: calc(var(--lines, 1) * 1lh); /* Reserves the height of the real text lines */
  line-clamp: var(--lines, 1); /* Limits real text to the bar count (see Fallbacks) */
  overflow: hidden;      /* Clips whatever the clamp or fallback cuts off */
  user-select: none;
  color: transparent;
  text-decoration: none; /* Link underlines would otherwise show through */
  background-color: var(--skeleton-tone);
  clip-path: var(--bars); /* Each element below sets its own --bars */
}

/* Inline links keep their own color and underline, so make them inherit the hidden text */
.skeleton[aria-busy="true"] :is(p, h2, li) a { color: inherit; text-decoration: none; }

/* Each bar is --skeleton-bar(line index, end position); --lines is the bar count (default 1) */
.skeleton[aria-busy="true"] h2 {
  --bars: shape(from 0 0, --skeleton-bar(0, 88%));
}

.skeleton[aria-busy="true"] p {
  --lines: 3;
  --bars: shape(from 0 0, --skeleton-bar(0, 100%), --skeleton-bar(1, 92%), --skeleton-bar(2, 68%));
}

.skeleton[aria-busy="true"] a:where(:not(:is(p, li, h1, h2, h3) a)) {
  --bars: shape(from 0 0, --skeleton-bar(0, 42%));
}
```

Set shape on `--bars`; read it with `clip-path: var(--bars)`. Do not call `--skeleton-bar()` directly inside `clip-path: shape()`; some browsers then discard following rules.

Derive bar size from element, not per element: `cap` follows font size, so headings get taller bars than body text without overrides. `lh` gives line pitch, so bars land where real lines would and placeholders match text height for any leading. Do not size bars in `lh` alone (scales with line-height, not glyph size) or with fixed values needing different number per element.

Set `--lines` to bar count (default `1`). `line-clamp` limits real text to that many lines; `lh`-based `min-block-size` reserves their height because `line-clamp` alone does not. `min-block-size` does not stop surplus text growing box, so where `line-clamp` is unsupported, use fallback below.

For multiple bars, call `--skeleton-bar()` once per bar with index and end position. `shape()` cannot repeat path from count, so write out each call. Bars offset by `n × 1lh`; `--lines` is bar count so `min-block-size` reserves total height.

Bars reused across elements can be memoized once in shared rule, named by index and end position; each element only lists them. They resolve against each element's own `--bar-*` values.

```css
.skeleton[aria-busy="true"] :is(p, h2, li, a:where(:not(:is(p, li, h1, h2, h3) a))) {
  --skeleton-bar-0: --skeleton-bar(0);
  --skeleton-bar-1-92p: --skeleton-bar(1, 92%);
}

.skeleton[aria-busy="true"] p {
  --bars: shape(from 0 0, var(--skeleton-bar-0), var(--skeleton-bar-1-92p), --skeleton-bar(2, 68%));
}
```

| Element | Treatment |
|---|---|
| `h1`–`h3` | 1 bar, sized by heading's own font size so hierarchy matches real template. For headings that usually wrap, add second `--skeleton-bar()` and set `--lines: 2` |
| `p` | 3 bars, last shorter like real paragraph. A one-line paragraph in real template (byline or metadata row, e.g. `p:has(> time)`) gets 1 short bar and `--lines: 1`, so card does not read as extra paragraphs |
| `li` | 1 bar each, drawn by `li::after`, native marker replaced by `li::before` dot (see Lists); vary widths. Leave list padding alone so indent matches real list |
| `a` | Standalone link (not inside `p`, `li` or heading): 1 short bar (ending at 42%). Inline links hide with surrounding text |

## 4. Lists

Items are one line tall, not blocks. Hide native marker; draw bullet with `li::before` (`::marker` cannot size reliably). Set `list-style: none` and `position: relative`, clear item fill, draw bar with `li::after` using `--bar-height` and `--bar-radius` to match other bars. Size dot in `em` (scales with text) in `--skeleton-tone`. Leave `padding-inline-start` untouched so loaded indent matches and nothing shifts. Set `clip-path: none` and `overflow: visible` so outside dot shows. Applies to numbered lists too.

```css
.skeleton[aria-busy="true"] li {
  list-style: none;      /* Hides the native marker */
  position: relative;
  background: none;      /* The bar is drawn by ::after */
  clip-path: none;       /* Would clip the dot outside the item */
  overflow: visible;     /* Lets the dot show */

  &::before,
  &::after {
    content: "";
    position: absolute;
    background-color: var(--skeleton-tone);
  }

  &::before {
    inset-inline-start: -1.25em;
    inset-block-start: .5lh;
    translate: 0 -50%;
    inline-size: .6em;   /* Scales with the item's text size */
    block-size: .6em;
    border-radius: 50%;
  }

  &::after {
    inset-inline-start: 0;
    inset-block-start: calc(var(--bar-gap) / 2);
    inline-size: var(--line-one, 100%); /* Set per item to vary widths */
    block-size: var(--bar-height);
    border-radius: var(--bar-radius);
  }
}
```

## 5. Media and avatars

Style real `<img>`, `<video>` or `<canvas>` in place; do not swap in placeholder `<div>`. Push picture outside box so tone shows through; reserve space with `aspect-ratio`. This needs definite dimensions, so set `inline-size` (or `block-size`) too.

```css
.skeleton[aria-busy="true"] :is(img, video, canvas) {
  background-color: var(--skeleton-tone);
  aspect-ratio: 16 / 10;
  object-position: -9999px 0; /* A length, not a percentage, moves the picture outside the box so it is clipped */
}

.skeleton[aria-busy="true"] .avatar {
  border-radius: 50%;
  aspect-ratio: 1;
}
```

- Use length for `object-position`. Percentage does not move picture out of box.
- DO NOT use `content: linear-gradient()` to remove picture: not interoperable and fails on `<video>` or `<canvas>`.
- Neither technique works on inline `<svg>`.
- Remove `controls` from skeleton `<video>`; browser controls still draw over placeholder.

## 6. Controls and chips

Visible-shape elements without children having their own skeleton treatment (buttons, inputs, badges, chips) already have shape. Keep size, padding, border width and `border-radius`; only hide content and apply skeleton fill. DO NOT replace them with text bars or give fixed block size, which shifts layout when real control arrives.

Containers such as card, `<footer>` or `<nav>` keep real background and layout. Style text, media and controls inside them instead.

```css
.skeleton[aria-busy="true"] :is(button, input) { /* Add badge and chip selectors here */
  color: transparent;
  border-color: transparent; /* Keeps the border width, so the box does not change size */
  caret-color: transparent;
  background-image: none;    /* Drop a real gradient; the shimmer sets its own */
  user-select: none;
  background-color: var(--skeleton-tone);
}

.skeleton[aria-busy="true"] input::placeholder {
  color: transparent;
}

.skeleton[aria-busy="true"] button > * { /* Add badge and chip selectors here too */
  visibility: hidden; /* Icons and nested elements keep their space but disappear */
}
```

Put representative label in skeleton markup (as above) so control gets natural size. If label unknown, give empty button line box with `::before { content: "\200b" }` and size inline axis with `ch` or `em`, not fixed length.

| Element | Treatment |
|---|---|
| `button` | Own padding, border and radius, with tone fill and label hidden |
| `input` | Own size, padding, border and radius, with tone fill; value and placeholder hidden |
| Badge, chip | Own padding and radius, with tone fill and text hidden |

## 7. Simplify

Skeleton is simplification, not copy. Keep what defines silhouette (media, title, few body lines, primary action); hide rest.

- Cap long text at 3–4 bars by calling `--skeleton-bar()` that many times. `line-clamp` (or fallback) and `overflow: hidden` stop surplus text adding lines. Cap collections at few items as below.
- To cap items, use fixed `:nth-child(n + N)` selector with `display: none`. If count must come from custom property, read it in small script; CSS cannot use custom properties inside `:nth-child()`.
- Remove whole cards or rows with `display: none`. For items inside card, use `visibility: hidden` so card height does not change when real content arrives.
- Hide what removal does not change container height; keep or reserve what it does.

## 8. Shimmer

Add shimmer so users know placeholders are actively loading, not broken.

Paint shimmer on each placeholder shape's own `background`, not parent overlay, so every element works alone and you can apply skeleton to just updating part of card. Keep tone as `background-color`; add 110° `linear-gradient` as `background-image`: transparent, `--skeleton-highlight`, transparent. Use `background-attachment: fixed` so all shapes share one coordinate space and sweep in sync, with `background-position` keyframe animation over about 1.8s, linear and infinite. Do not use `mix-blend-mode`: assumes light surface, and themed `--skeleton-tone` and `--skeleton-highlight` already adapt to any surface.

With `background-attachment: fixed` sweep is sized to viewport, so small loading area catches highlight only briefly per pass. Shorten duration for small areas.

List items paint shimmer on `li::after` bar, not `li`, which has no fill.

DO NOT animate `clip-path` shape or bar visibility: it flashes. Animate background.

MANDATORY: Apply shimmer (gradient and animation) only under `@media (prefers-reduced-motion: no-preference)`. Without it, placeholders stay visible as flat `--skeleton-tone` fill.

## Fallbacks

### shape()

Baseline status for shape(): Newly available. It's been Baseline since 2026-02-24.
Supported by: Chrome 135 (Apr 2025), Edge 135 (Apr 2025), Firefox 148 (Feb 2026), and Safari 18.4 (Mar 2025).

If your Baseline target lacks `shape()` in `clip-path`, other browsers show solid `--skeleton-tone` fill with `border-radius` on same elements, sized by `min-block-size` in `lh` units. Multi-line bars and variable lengths are progressive enhancement; layout reservation still prevents shift.

```css
@supports not (clip-path: shape(from 0 0, close)) {
  .skeleton[aria-busy="true"] :is(p, h2, li, a:where(:not(:is(p, li, h1, h2, h3) a))) {
    border-radius: var(--bar-radius);
  }
}
```

Multi-line bars and variable lengths belong to `shape()` enhancement; without it, each element is one solid rounded block. List items always draw one bar and keep their outside bullet.

### @function

Browser support for @function: Limited availability.
Supported by: Chrome 139 (Aug 2025) and Edge 139 (Aug 2025).
Unsupported in: Firefox and Safari.

If your Baseline target lacks `@function`, do not use CSS functions: write each bar as `shape()` subpath in `--bars`, and same for bullet's two arcs. Browsers without `@function` otherwise drop `--bars` and show solid `--skeleton-tone` fill without bars. Single bar ending at 42%:

```css
.skeleton[aria-busy="true"] a:where(:not(:is(p, li, h1, h2, h3) a)) {
  --bars: shape(from var(--bar-radius) 0,
    hline to calc(42% - var(--bar-radius)),
    arc to 42% var(--bar-radius) of var(--bar-radius) var(--bar-radius) cw,
    vline to calc(var(--bar-height) - var(--bar-radius)),
    arc to calc(42% - var(--bar-radius)) var(--bar-height) of var(--bar-radius) var(--bar-radius) cw,
    hline to var(--bar-radius),
    arc to 0 calc(var(--bar-height) - var(--bar-radius)) of var(--bar-radius) var(--bar-radius) cw,
    vline to var(--bar-radius),
    arc to var(--bar-radius) 0 of var(--bar-radius) var(--bar-radius) cw,
    close);
}
```

For each further bar, add `move to` and another closed rounded rectangle to same `shape()`, adding `n × (--bar-height + --bar-gap)` to every y coordinate, each with own end position.

### line-clamp

Line-clamp is not natively supported by any major browser yet.

If your Baseline target lacks `line-clamp`, cap height instead. `overflow: hidden` clips excess; cap equals bar count's height in `lh` units, so layout is unchanged.

```css
@supports not (line-clamp: 1) {
  .skeleton[aria-busy="true"] :is(p, h2, li, a:where(:not(:is(p, li, h1, h2, h3) a))) {
    max-block-size: calc(var(--lines, 1) * 1lh);
  }
}
```
