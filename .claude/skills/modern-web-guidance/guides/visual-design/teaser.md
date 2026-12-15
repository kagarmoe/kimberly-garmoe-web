# Teaser

## Overview

To fade end of container's content (e.g. teaser for payment-walled text), use CSS Masking with linear gradient, not semi-transparent overlay. Overlays constrain background and interaction design.

- Use this for content truncated at source, not only via CSS. To show scroll container has more content, see `scrollability-affordance-hints` (via `npx -y modern-web-guidance@latest retrieve "scrollability-affordance-hints"`). For few lines of plain text need ellipsis, use `line-clamp`.
- Use this for block content. For single-line overflow, see `single-line-overflow` (via `npx -y modern-web-guidance@latest retrieve "single-line-overflow"`).

## Choosing a treatment

- Use **fade** when content continues elsewhere.
- Add **blur** over fade for payment-walled content: reader sees more text exists but can't read it.

Mask or blur changes only paint, not content. Content stays in DOM, accessibility tree, find-in-page, copy, and paste.

- DO NOT leave links or controls in faded part: they stay focusable while unreadable.
- Put call to action (e.g. subscribe button) after masked element, not inside it, so it does not fade.

## Fading the end of the teaser

```css
.teaser {
  /* Size the fade in lines (3lh is an example value), not as a percentage:
     a percentage grows with the content, so a long excerpt would be mostly faded */
  mask-image: linear-gradient(to top, transparent, black 3lh);
}
```

- If CSS cuts excerpt instead of markup, limit it with `max-block-size` and `overflow: clip` so teaser is not scroll container. Same mask applies.
- For vertical writing modes, point gradient in block direction (`to left` for `vertical-rl`, `to right` for `vertical-lr`). Don't repeat gradient; set CSS variable with direction.

## Optional: blur the end of the faded text

Draw blur with pseudo-element over end of teaser. Mask on it ramps blur in gradually, with no visible starting line.

MANDATORY: Put pseudo-element on parent of faded element, not faded element itself. `backdrop-filter` inside masked element does not blur its text.

```html
<div class="teaser-blur">
  <div class="teaser">…</div>
</div>
```

```css
.teaser-blur {
  position: relative;
}

/* Starts fading before the blur starts: see below */
.teaser-blur .teaser {
  mask-image: linear-gradient(to top, transparent, black 9lh);
}

.teaser-blur::after {
  /* Example value: a small radius is enough, because the text also fades out */
  --blur: 0.1em;
  /* How far the pseudo-element extends past the text */
  --bleed: calc(2 * var(--blur));
  content: "";
  position: absolute;
  inset-inline: calc(-1 * var(--bleed));
  inset-block-end: calc(-1 * var(--bleed));
  /* Example value: how much of the text is blurred. Make it shorter than the fade. */
  block-size: calc(5lh + var(--bleed));
  backdrop-filter: blur(var(--blur));
  /* Ramps the blur in from the end of the text */
  mask-image: linear-gradient(to top, black 5lh, transparent);
}
```

- MANDATORY: Extend pseudo-element past text on inline sides and at end. `backdrop-filter` paints only inside its element; without this bleed, blurred text cuts off in straight line at text edges.
- Bleed must be at least blur radius. Blur spreads beyond its radius, so snippet uses twice radius.

Keep fade on `.teaser`. Blurred text then fades into background instead of ending at hard edge.

- MANDATORY: Start fading before blur starts, so fade is longer than blur (snippet fades over 9lh and blurs over 5lh).
  - Blurred text looks heavier than crisp text at same opacity. If both start together, text becomes more prominent where blur begins, then fades.
  - Blur has only already-faded text to work with; fade can't be so long blurred part is nearly transparent.
- Keep blur radius small. Mask cross-fades sharp text with blurred text, so large radius shows ghost of sharp text through blur.
- To grow blur radius toward text end instead of cross-fading, stack 4–6 overlay elements over teaser end.
  - Give each larger `backdrop-filter: blur()` radius than previous one (e.g. `1px`, `2px`, `4px`, `8px`).
  - Give each `mask-image` band overlaps its neighbours so steps blend.
  - This costs one element and one compositing pass per step. DO NOT use SVG filter (`backdrop-filter: url(…)`) to avoid extra elements.

## Fallback strategies

### Fallbacks & browser support for masks

Baseline for Masks: Widely available since 2023-12-07.
Supported by: Chrome 120 (Dec 2023), Edge 120 (Dec 2023), Firefox 53 (Apr 2017), and Safari 15.4 (Mar 2022).

No fallback needed. DO NOT add `-webkit-mask-image` declarations.

### Fallbacks & browser support for the `lh` unit

Baseline for lh unit: Widely available since 2023-11-21.
Supported by: Chrome 109 (Jan 2023), Edge 109 (Jan 2023), Firefox 120 (Nov 2023), and Safari 16.4 (Mar 2023).

No fallback needed.

### Fallbacks & browser support for `backdrop-filter`

Baseline for backdrop-filter: Newly available since 2024-09-16.
Supported by: Chrome 76 (Jul 2019), Edge 79 (Jan 2020), Firefox 103 (Jul 2022), and Safari 18 (Sep 2024).

Blur is progressive enhancement: without `backdrop-filter`, text is not blurred but still fades out. No fallback needed.

`backdrop-filter` does not apply SVG filter references (`url(…)`) in Safari and Firefox, so SVG-based blur renders no blur there.
