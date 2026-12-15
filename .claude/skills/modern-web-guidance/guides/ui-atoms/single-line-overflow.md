# Single-line text overflow

Single-line text (tab/chip labels, table cells, sidebar items, file names, media titles) often exceeds its space with user content and translations.

Keep full text in the DOM; adapt rendering only. Full text stays the accessible name and what find-in-page, copy, and search use.

This guide excludes cases where wrapping is acceptable.

1. Display truncated text.
2. Let users find full text.

## How to display truncated text

Truncation is visual only: screen readers announce full text, find-in-page matches it, copying copies it. Never cut the string in script.

### 1. Truncate with an ellipsis (at the end or middle)

```css
.label {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
```

- Use `overflow: hidden`, not `clip`. Both render the ellipsis, but only `hidden` makes a scroll container, required by fade, scroll reveal, and CSS detection below.
- Flex/grid: let the containing item shrink. Items refuse to shrink below content by default (`min-inline-size: auto`). If the truncated element is the item, `overflow: hidden` allows it; if a descendant (e.g., label in a button), set `min-inline-size: 0` on the item.
- Tables: set `table-layout: fixed` and an inline size. Automatic layout grows cells to fit text instead of truncating.
- An element's own `overflow: hidden` does not clip its focus outline, so buttons and links truncate directly. An ancestor clipping overflow (e.g., a scrolling row) clips outlines; give those items inset outline (`outline-offset: -2px`).

#### Keeping the end visible

Wrap the part that may truncate (e.g., before the file extension or last few characters); leave the end as plain text. Split in markup (or once in script during rendering), never by cutting characters.

```html
<!-- No whitespace before the extension, or it renders as a space -->
<span class="filename"><span>quarterly-report-final-v2</span>.pdf</span>
```

```css
.filename {
  display: flex;
  white-space: nowrap;
}

/* The trailing text is an anonymous flex item, which never shrinks below its content */
.filename > span {
  overflow: hidden;
  text-overflow: ellipsis;
}
```

### 2. Fade out the end

Use a mask that fades the text end only on overflow; fitting text fades needlessly. An `overflow: hidden` scroll container's scroll timeline is active only on overflow, so an animation on it applies exactly when text truncates:

```css
/* --truncated is the flag the animation sets, registered so it does not inherit into nested elements.
   --fade-size is the configured size, registered so it can transition. */
@property --truncated {
  syntax: "<integer>";
  inherits: false;
  initial-value: 0;
}

@property --fade-size {
  syntax: "<length>";
  inherits: false;
  initial-value: 0px;
}

.label {
  white-space: nowrap;
  overflow: hidden;
  /* Example value: how much of the text fades */
  --fade-size: 2rem;
  /* Gradient directions and positions are physical, so flip them for right-to-left text */
  --fade-dir: right;
  --fade-pos: 100%;
  /* An opaque layer that is not clipped to the box, minus a band at the end.
     Masking only the band keeps everything else visible, including a focus outline outside the box.
     The band is --fade-size while truncated, 0 otherwise. */
  mask:
    linear-gradient(black, black) no-clip subtract,
    linear-gradient(to var(--fade-dir), transparent, black) var(--fade-pos) 0 / calc(var(--truncated) * var(--fade-size)) 100% no-repeat no-clip;
  /* Sets the flag only while the text overflows: with no overflow the timeline is inactive and the animation has no effect */
  animation: truncated linear both;
  animation-timeline: scroll(self inline);

  &:dir(rtl) {
    --fade-dir: left;
    --fade-pos: 0;
  }
}

@keyframes truncated {
  from, to {
    --truncated: 1;
  }
}
```

Keep keyframes to the flag and derive the band from it. The reveal below transitions `--fade-size`; keyframes setting band or mask directly would not follow in every browser.

DO NOT use a single gradient as the mask: masks clip to the border box by default and hide the element's focus outline outside it.

### 3. Replace with a predefined shorter version

Put both versions in markup and switch via a container query on the cell/item. Short version is presentational: hide it from assistive technology and selection; hide long version visually, not `display: none`, so full text stays the accessible name and copy/find-in-page text.

```html
<!-- The wrapper is the container: size containment has no effect on table cells themselves -->
<td><div class="day"><span class="long">Saturday</span><span class="short" aria-hidden="true">Sat</span></div></td>
```

```css
.day {
  container-type: inline-size;
}

.short {
  display: none;
  user-select: none;
}

/* Example threshold: relative units resolve against the container's own font */
@container (inline-size < 6em) {
  /* Visually hidden, but still in the accessibility tree */
  .long {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .short {
    display: inline;
  }
}
```

## Reveal full text on demand

Reveal on `:hover` and `:focus-visible` of the interactive element, never hover alone. Move text only under `prefers-reduced-motion: no-preference`; else keep the ellipsis.

Hover/focus reveals nothing on touch. Give full text another route: selected item shows it untruncated (selected tab never shrinks), row opens a detail view, or full text appears elsewhere.

Choose by whether the element may grow:

1. **Scroll the text inside its box** when nothing else may move: grids, tables, tab strips, dense lists. Element keeps its size.
2. **Expand the element** when it may grow to its text, e.g., a chip/tag with `min-inline-size` and `max-inline-size`. Siblings shift; avoid grids/tables where it breaks alignment.
3. **Use a tooltip** when it adds information beyond the label, or full text may be very long (methods 1 and 2 tolerate extreme variance less)

### 1. Scroll the text inside its box

Move text by width difference (percentage margin to element, percentage translate to text). Scroll timeline flags truncation in a custom property; style query limits motion to truncated text. Inner `span` is the moving box (only extra markup); works on non-interactive elements like list items, hover still reveals.

```html
<a class="label" href="…"><span>Meeting notes from Tuesday afternoon</span></a>
```

```css
.label {
  display: block;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  /* Active only while the text overflows */
  animation: truncated linear both;
  animation-timeline: scroll(self inline);
}

/* The same flag as the fade, registered there so it does not inherit */
@keyframes truncated {
  from, to {
    --truncated: 1;
  }
}

@media (prefers-reduced-motion: no-preference) {
  /* Outside the query: a container cannot query itself */
  .label:is(:hover, :focus-visible) {
    text-overflow: clip;
  }

  @container style(--truncated: 1) {
    .label:is(:hover, :focus-visible) > span {
      /* Needs its own box to be moved. It stays inline otherwise, so the ellipsis renders. */
      display: inline-block;
      /* Forward by the element's width, then back by the text's own width */
      margin-inline-start: 100%;
      /* 1px short, so the text still overflows and the timeline stays active */
      translate: calc(1px - 100%);
      /* Example values. Set only here: when the pointer leaves, the text snaps back behind the ellipsis */
      transition: margin-inline-start 2s ease-in, translate 2s ease-in;
    }

    /* The overflow is on the left, so the text moves right */
    .label:is(:hover, :focus-visible):dir(rtl) > span {
      translate: calc(100% - 1px);
    }
  }
}
```

Longer text scrolls faster (fixed duration); CSS cannot measure text. For constant speed, set `--scroll-width` in the detection `ResizeObserver` below to hidden width (`scrollWidth - clientWidth`, as a number), and derive duration for scroll and fade:

```css
/* Example speed: 10ms per hidden pixel. Without script, assumes 200px. */
transition-duration: calc(var(--scroll-width, 200) * 10ms);
```

Use a slow-start, accelerating timing function like `ease-in`: a passing pointer barely moves text, and the end arrives quickly.

With a fade instead of an ellipsis, text scrolls under the fade and its end stays unreadable. Shrink the fade with scroll so it is gone when the end arrives:

```css
@media (prefers-reduced-motion: no-preference) {
  .label:is(:hover, :focus-visible) {
    --fade-size: 0px;
    /* Same duration and easing as the scroll. Set only here, so the fade is back as soon as the text snaps back. */
    transition: --fade-size 2s ease-in;
  }
}
```

### 2. Expand the element

Let the element grow to its text and transition growth. Set `interpolate-size: allow-keywords` so transition interpolates to `max-content`.

```css
.chip {
  /* Example values */
  min-inline-size: 6rem;
  max-inline-size: 12rem;
  interpolate-size: allow-keywords;

  & > span {
    display: block;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  &:is(:hover, :focus-visible) {
    max-inline-size: var(--expanded-max-inline-size, max-content);
  }

  @media (prefers-reduced-motion: no-preference) {
    transition: max-inline-size .3s;
  }
}
```

### 3. Use a tooltip

A tooltip is exposed as the element's description; the label stays its name.
If the tooltip repeats only the label, hide it from assistive technology (`aria-hidden="true"`), or screen readers announce text twice.
If it adds information, leave it exposed: name and description announce separately. If it also repeats the label, hide that part (`aria-hidden="true"` on it) so the description holds only the addition.
DO NOT rely on `title` alone: it is unreachable from keyboard and touch.
See `tooltip` (via `npx -y modern-web-guidance@latest retrieve "tooltip"`) for tooltips.

## Detecting whether the text is truncated

No property reports truncation. Derive it from overflow: an element is truncated when it can scroll toward its inline end. `text-overflow` changes only painting, so this holds with ellipsis too.

- In CSS, use a scroll-driven animation on the element's inline scroll timeline as in the fade above (active only while text overflows). Keyframes apply to the element; for descendants/pseudo-elements, set a custom property in keyframes and read it via style query. E.g., to hint hover reveals more:

  ```css
  /* Registered so the flag does not inherit into nested truncated elements */
  @property --truncated {
    syntax: "<integer>";
    inherits: false;
    initial-value: 0;
  }

  .label {
    animation: truncated linear both;
    animation-timeline: scroll(self inline);
  }

  @keyframes truncated {
    from, to {
      --truncated: 1;
    }
  }

  @container style(--truncated: 1) {
    .label > span {
      text-decoration: underline dotted;
    }
  }
  ```

  The element's `animation` carries detection: add other animations to that list; redeclaring `animation` replaces it.
  DO NOT use a scroll-state query (`scrollable`): the spec excludes `overflow: hidden` containers, so browsers matching today may stop.

- In script, when the result drives something CSS cannot (adding a tooltip, setting an attribute), compare `scrollWidth` to `clientWidth` in a `ResizeObserver`. Re-run on text changes: it reacts only to size changes.

  ```js
  const observer = new ResizeObserver(entries => {
    for (const { target } of entries) {
      target.classList.toggle('truncated', target.scrollWidth > target.clientWidth);
    }
  });
  observer.observe(label);
  ```

## Fallback strategies

### Fallbacks & browser support for scroll-driven animations

Scroll-driven animations: Newly available, Baseline since 2026-10-27.
Supported: Chrome 115 (Jul 2023), Edge 115 (Jul 2023), Firefox 159 (Oct 2026), and Safari 26 (Sep 2025).

Without scroll-driven animations, fade, hint, and scroll reveal never show: text clips with no indication. If your Baseline target lacks support, toggle a class from script: `ResizeObserver` compares `scrollWidth` to `clientWidth`; the class sets the same flag as keyframes (re-run on text changes; it reacts only to size changes).

```js
if (!CSS.supports('animation-timeline', 'scroll()')) {
  const observer = new ResizeObserver(entries => {
    for (const { target } of entries) {
      target.classList.toggle('truncated', target.scrollWidth > target.clientWidth);
    }
  });

  for (const label of document.querySelectorAll('.label')) {
    observer.observe(label);
  }
}
```

```css
/* Same as the keyframes */
.label.truncated {
  --truncated: 1;
}
```

### Fallbacks & browser support for style queries

Container style queries: Newly available, Baseline since 2026-05-19.
Supported: Chrome 111 (Mar 2023), Edge 111 (Mar 2023), Firefox 151 (May 2026), and Safari 18 (Sep 2024).

Without style queries, fade still works (on the element), but hint and scroll reveal never apply. Gate them on the class from the fallback above and set it without `CSS.supports`: at-rules cannot be feature-detected.

```css
/* Same as the style queries */
.label.truncated > span {
  text-decoration: underline dotted;
}

@media (prefers-reduced-motion: no-preference) {
  .label.truncated:is(:hover, :focus-visible) > span {
    display: inline-block;
    margin-inline-start: 100%;
    translate: calc(1px - 100%);
    transition: margin-inline-start 2s ease-in, translate 2s ease-in;
  }
}
```

### Fallbacks & browser support for `interpolate-size`

interpolate-size: Limited availability.
Supported: Chrome 129 (Sep 2024) and Edge 129 (Sep 2024).
Unsupported: Firefox and Safari.

Without it, `max-content` cannot interpolate and the element expands instantly. Transition to a length slightly wider than the longest text; growth stops once text fits, so a much larger value cuts the transition short.

```css
.chip {
  @supports not (interpolate-size: allow-keywords) {
    --expanded-max-inline-size: 20rem;
  }
}
```

### Fallbacks & browser support for container queries

Container queries (size): Widely available, Baseline since 2023-02-14.
Supported: Chrome 105 (Sep 2022), Edge 105 (Sep 2022), Firefox 110 (Feb 2023), and Safari 16 (Sep 2022).

Container queries and their units are widely available. No fallback is needed.

### Fallbacks & browser support for masks

Masks: Widely available, Baseline since 2023-12-07.
Supported: Chrome 120 (Dec 2023), Edge 120 (Dec 2023), Firefox 53 (Apr 2017), and Safari 15.4 (Mar 2022).

Masks, including `mask-composite` and `mask-clip: no-clip`, are widely available. No fallback is needed.
