# Star rating

Build a half-star rating. Before markup or CSS, pick one variant from task:

* **Read-only** (`<meter class="rating">`): shows existing score.
* **Interactive** (`<input type="range" class="rating">`): collects user rating, optionally showing average score in distinct fill until edited. Default when task is ambiguous.

Do not use radio buttons, clickable `<span>`s, or ARIA `slider` roles. Native range input provides keyboard, pointer, touch, and assistive technology behavior.

## Draw the stars with a mask and a gradient

Define custom properties: `--star-size` (at least `3rem` so each half star is `1.5rem` / `24px`; shrink via `clamp()` only on very narrow viewports), filled, average, and empty colors for light and dark schemes, and `--icon-star` as `url()` to star icon (SVG file or data URI; see `icons` (via `npx -y modern-web-guidance@latest retrieve "icons"`)). Read `--max` and `--control-value` via typed `attr()` on `.rating`. Repeat `--icon-star` with `repeat-x` as `mask` over hard-stop `linear-gradient` driven by `--control-value`. In forced-colors mode, override star colors with `light-dark(CanvasText, Highlight)` for filled stars and `color-mix()` of `CanvasText` and `Canvas` for empty stars (so contrast with `Canvas` holds in any scheme), and opt out of color adjustment (see `color` (via `npx -y modern-web-guidance@latest retrieve "color"`).

```css
:root {
  --color-star-filled: #fbbf24;
  --color-star-average: light-dark(#6366f1, #a5b4fc);
  --color-star-empty: light-dark(#c9c9d4, #4a4a58);
}

.rating {
  --max: attr(max type(<number>), 5);
  --control-value: attr(value type(<number>), 0);
  --_offset: 0px;
  --_dir: to right;
  --_edge: left;
  --_clip-left: var(--_offset);
  --_clip-right: 0px;
  --_display-value: var(--control-value);
  inline-size: calc(var(--star-size) * var(--max));
  block-size: var(--star-size);
  /* Hard stop at offset + display-value fills partial and half stars */
  --_stars-bg: linear-gradient(var(--_dir),
      var(--color-star-filled) calc(var(--_offset) + var(--_display-value) * var(--star-size)),
      var(--color-star-empty) 0);
  --_stars-mask: var(--icon-star) 0 0 / var(--star-size) var(--star-size) repeat-x;

  &:dir(rtl) {
    --_dir: to left;
    --_edge: right;
    --_clip-left: 0px;
    --_clip-right: var(--_offset);
  }

  @media (forced-colors: active) {
    --color-star-filled: light-dark(CanvasText, Highlight);
    --color-star-average: light-dark(CanvasText, Highlight);
    --color-star-empty: color-mix(in srgb, CanvasText 40%, Canvas);
    forced-color-adjust: none;

    &::-webkit-meter-bar,
    &::-webkit-slider-runnable-track,
    &::-webkit-slider-thumb {
      forced-color-adjust: none;
    }

    &::-moz-meter-bar,
    &::-moz-range-track,
    &::-moz-range-thumb {
      forced-color-adjust: none;
    }
  }
}
```

### Distinct filled and empty star icons

With different empty/filled icons (e.g. outlined and solid star), define `--icon-star-empty` and `--icon-star-filled` with matching outer silhouettes (e.g. identical `viewBox` and `stroke-width` so half stars align). Composite three `mask` layers, since one image cannot show two icons: empty icon across row, hard-stop gradient clipping at `--_fill-stop`, and filled icon clipped to filled portion.

Keep `attr()`-derived values (`--_fill-stop` in `--_mask-clip`, `--_offset` in `mask-position`) out of custom properties holding icon `url()`s, or `attr()` tainting drops `url()` layers. Apply composite `mask` directly on `meter.rating` and range track pseudo-elements:

```css
.rating {
  --_fill-stop: calc(var(--_offset) + var(--_display-value) * var(--star-size));
  --_stars-bg: linear-gradient(var(--_dir),
      var(--color-star-filled) var(--_fill-stop),
      var(--color-star-empty) 0);
  --_mask-empty: var(--icon-star-empty) 0 0 / var(--star-size) var(--star-size) repeat-x;
  --_mask-filled: var(--icon-star-filled) 0 0 / var(--star-size) var(--star-size) repeat-x;
  --_mask-clip: linear-gradient(var(--_dir), #000 var(--_fill-stop), transparent 0);
}

/* On meter.rating */
mask: var(--_mask-empty) add, var(--_mask-clip) intersect, var(--_mask-filled);
mask-position: var(--_edge) 0 top 0, 0 0, var(--_edge) 0 top 0;
/* On &::-webkit-slider-runnable-track and &::-moz-range-track */
mask: var(--_mask-empty) add, var(--_mask-clip) intersect, var(--_mask-filled);
/* Shift the star layers without tainting url() */
mask-position: var(--_edge) var(--_offset) top 0, 0 0, var(--_edge) var(--_offset) top 0;
```

**Limitation:** shared `mask` layers make enlarging only the hovered star awkward; it needs an extra mask layer.

To transition or animate fill, mirror `--control-value` into component-specific `@property` (`syntax: "<number>"`), not direct registration of `--control-value`. Disable transitions or press animations under `prefers-reduced-motion: reduce`.

## Read-only rating: a meter

For an average or non-editable score, use `<meter class="rating" min="0" max="5" value="3.5">`. Give it an accessible name via `aria-labelledby` pointing at visible text including the score (e.g. `Average rating: 3.5 out of 5`; showing the number helps all users). Add `aria-valuetext` repeating the score (e.g. `3.5 out of 5`) so screen readers do not announce "70 percent", and text fallback inside `<meter>` (e.g. `3.5 out of 5`). Keep visible text, `aria-valuetext`, and `value` in sync when score changes. Reset native styling on `meter.rating`, apply `--_stars-bg` and `--_stars-mask`, and clear native WebKit/Firefox meter pseudo-elements:

```css
meter.rating {
  appearance: none;
  display: block;
  padding: 0;
  border: 0;
  background: var(--_stars-bg);
  mask: var(--_stars-mask);
  mask-position: var(--_edge) 0 top 0;

  &::-moz-meter-bar {
    appearance: none;
    border: 0;
    background: none;
  }

  &::-webkit-meter-bar,
  &::-webkit-meter-optimum-value,
  &::-webkit-meter-suboptimum-value,
  &::-webkit-meter-even-less-good-value {
    appearance: none;
    border: 0;
    background: none;
  }

  &::-webkit-meter-bar {
    block-size: 100%;
    inline-size: 100%;
  }
}
```

## Interactive rating: a styled range input

Use `<input type="range" class="rating" min="0" max="5" step="0.5" value="0" aria-valuetext="Not rated">` (adjust `max` and `step` for other scales or whole-star steps) with an associated visible `<label>` and `aria-valuetext` stating the scale (e.g. `"2.5 out of 5 stars"`, or `"Not rated"` before editing, `"0 out of 5 stars"` after interaction unless `0` clears the rating). If showing visible `<output for="...">`, set `aria-hidden="true"` so screen readers do not announce changes twice alongside `aria-valuetext`.

Reset native range styling. Add a visible `:focus-visible` outline with 3:1 contrast, offset to clear stars. Size track to `(max - min + step) * star-size` with a `step`-wide invisible thumb (see `slider` (via `npx -y modern-web-guidance@latest retrieve "slider"`)). This puts the `0` zone left of the first star and centers each step on its star/half-star, so native clicks select correctly without JS. Paint stars on separate WebKit/Firefox track pseudo-elements, clipped past the leading `0` offset, so the input focus ring is never clipped:

```css
input[type="range"].rating {
  --min: attr(min type(<number>), 0);
  --step: attr(step type(<number>), 1);
  --_offset: max(0px, calc((var(--step) - var(--min)) * var(--star-size)));
  --_raw-preview: calc(var(--min) - var(--step) / 2 + var(--pointer-x) * (var(--max) - var(--min) + var(--step)));
  --_preview-value: clamp(var(--min), round(nearest, var(--_raw-preview), var(--step)), var(--max));
  --_display-value: var(--_preview-value, var(--control-value));
  inline-size: calc(var(--_offset) + var(--max) * var(--star-size));
  appearance: none;
  margin: 0;
  border: 0;
  background: transparent;
  cursor: pointer;

  &::-webkit-slider-runnable-track {
    block-size: 100%;
    background: var(--_stars-bg);
    mask: var(--_stars-mask);
    mask-position: var(--_edge) var(--_offset) top 0;
    clip-path: inset(0 var(--_clip-right) 0 var(--_clip-left));
  }

  &::-moz-range-track {
    block-size: 100%;
    background: var(--_stars-bg);
    mask: var(--_stars-mask);
    mask-position: var(--_edge) var(--_offset) top 0;
    clip-path: inset(0 var(--_clip-right) 0 var(--_clip-left));
  }

  /* Step-wide thumb aligns native step snapping with star halves without JS */
  &::-webkit-slider-thumb {
    appearance: none;
    inline-size: calc(var(--step) * var(--star-size));
    block-size: 100%;
    border: 0;
    background: transparent;
    box-shadow: none;
  }

  &::-moz-range-thumb {
    inline-size: calc(var(--step) * var(--star-size));
    block-size: 100%;
    border: 0;
    background: transparent;
  }
}
```

`attr()` reads only the `value` attribute. `.value` property changes (from script or programmatic code) are not reflected and fire no `input` event. Set `--control-value` from `.value` on load and `input`; update `aria-valuetext` (and any visible `<output>`) to a readable string like `"2.5 out of 5 stars"`.

```js
const range = document.querySelector('input[type="range"].rating');
const sync = () => {
  range.style.setProperty('--control-value', range.value);
  range.setAttribute('aria-valuetext', `${range.value} out of ${range.max} stars`);
};
sync();
range.addEventListener('input', sync);
```

Preview on pointer hover: set `--pointer-x` to pointer position along input, normalized `0` to `1`, from the right on RTL pages. Skip touch and disabled inputs. Clear it on `input`, `blur`, and pointer leave so keyboard changes are not masked.

```js
const clear = () => range.style.removeProperty('--pointer-x');

range.addEventListener('pointermove', (event) => {
  if (event.pointerType === 'touch' || range.disabled) return;
  const { left, right, width } = range.getBoundingClientRect();
  const x = getComputedStyle(range).direction === 'rtl' ? right - event.clientX : event.clientX - left;
  range.style.setProperty('--pointer-x', Math.min(1, Math.max(0, x / width)));
});

for (const type of ['pointerleave', 'pointercancel', 'blur', 'input']) {
  range.addEventListener(type, clear);
}
window.addEventListener('blur', clear);
```

Optional: to show an average until the user rates, set `data-average="3.7"` on `input[type="range"].rating` (`--control-value` is not limited by `step`, so no rounding needed). Override `--color-star-filled: var(--color-star-average)` on `.rating[data-average]:not([data-edited]):not(:hover)` with a distinct color. Initialize `--control-value` and `aria-valuetext` (e.g. `"Not rated, average 3.7 out of 5 stars"`) from `dataset.average` until the first `input` sets `range.dataset.edited = ''`.

## Fallbacks

### attr()

Browser support for attr(): Limited availability.
Supported by: Chrome 133 (Feb 2025), Edge 133 (Feb 2025), and Firefox 155 (Sep 2026).
Unsupported in: Safari.

Where `attr()` is unsupported, `--min`, `--max`, `--step`, and `--control-value` on `<meter>` and `<input type="range">` are unset. Fallback via feature detection and progressive enhancement: CSS defaults render a default-scale rating immediately; script then applies real attribute values. Provide CSS defaults so layout does not shift before script runs. Set values from element IDL properties only when the attribute exists, and use `MutationObserver` to sync attribute changes:

```css
@supports not (width: attr(value type(<number>), 0)) {
  .rating {
    --min: 0;
    --max: 5;
    --step: 1;
    --control-value: var(--min);
  }

  /* A range input starts at the midpoint; a meter starts at its min */
  input[type="range"].rating {
    --control-value: calc(var(--min) + (var(--max) - var(--min)) / 2);
  }
}
```

```js
if (!CSS.supports('width', 'attr(value type(<number>), 0)')) {
  const properties = { min: '--min', max: '--max', step: '--step', value: '--control-value' };
  const sync = (el) => {
    for (const [name, property] of Object.entries(properties)) {
      if (el.hasAttribute(name)) el.style.setProperty(property, el[name]);
    }
  };
  const observer = new MutationObserver((records) => records.forEach((record) => sync(record.target)));
  for (const el of document.querySelectorAll('meter.rating, input[type="range"].rating')) {
    sync(el);
    observer.observe(el, { attributes: true, attributeFilter: Object.keys(properties) });
  }
}
```
