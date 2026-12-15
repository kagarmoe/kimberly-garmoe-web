# Equal-Width Text Lines

Poster-style lockups scale each line to container width for striking headings.
With `text-fit`, the browser scales each line during layout, staying correct on resize, copy changes, and font load.

For a single line filling its container (e.g. heading or pull quote), apply `text-fit` to that element. This guide covers multi-line lockups.

## Basic implementation

Note: Lockup line breaks are **forced** (each line is its own block) or **free** (browser-wrapped). This is a continuum: all forced, all free, or mixed.

For forced lines:
- Wrap each line in a `<span>` with `display: block`.
- Apply `white-space: nowrap` to each forced line `<span>`.

Guidelines:
- Use `text-fit: grow per-line-all <percentage>` on the heading.
- Use `per-line-all`, not `per-line`. `per-line` skips the last line and any line ending in a forced break, so with one block per line it scales nothing.
- `grow` cannot combine with `shrink`. Set base `font-size` to a max or min (for a better fallback or easier calculation), then set `text-fit` to `shrink` or `grow`. Without reason for `shrink`, prefer `grow` with a minimum `font-size` (safer for most cases).
- Always limit growth or shrinkage with the percentage (e.g. `300%`) as a guardrail.
- The container needs a definite inline size. `text-fit` never changes intrinsic size, so it does nothing on `fit-content`/`max-content` widths or content-sized flex/grid items.
- Trim leading above the first line and below the last. See `precise-text-alignment` (via `npx -y modern-web-guidance@latest retrieve "precise-text-alignment"`).
- Keep `line-height` at `1` or less; otherwise gaps between lines of different font sizes become unwieldy.
- IMPORTANT: Computed `font-size` is unchanged, so `em` spacing does not scale.
- To avoid accidental over-emphasized orphans, apply `text-wrap: balance` or `text-wrap: pretty` with free lines.


### Spacing

If all lines are forced, you get more spacing control:
- Apply `text-box: trim-both cap alphabetic` to each line block so its box hugs its glyphs, trimmed with scaled metrics. See `precise-text-alignment` (via `npx -y modern-web-guidance@latest retrieve "precise-text-alignment"`) for details.
- Space lines with Flexbox or Grid + `gap` on the heading, not `line-height`. Gaps stay uniform instead of growing with each line font size.

If some lines are free, do not use `text-box`. It trims only first and last lines, so outer lines hug glyphs while interior gaps keep leading. Let `line-height` govern all spacing.

## Visual design

- Lockups look best with significant font-size variance. Uniform text yields sizes neither equal nor different enough, violating _contrast_. Force variance via short lines: wrap emphasized words in a block and let the rest wrap (mixed lockup). This matters especially with `text-wrap: balance`.
- Prefer `text-transform: uppercase` for Western scripts; ascenders/descenders tend to trap space and/or overlap adjacent lines, looking less appealing.
- When forcing short lines, pick words that enhance the message when emphasized.
- **Limitation:** Growing text increases visual weight, and strokes look stronger. There is no counterbalance, e.g. reducing `font-weight` for larger text. No unit exists for the calculation because scaling does not affect font-relative units such as `em`.

## Fallback strategies

### For `text-box`

Support for text-box: Limited availability.
Supported: Chrome 133 (Feb 2025), Edge 133 (Feb 2025), Safari 18.2 (Dec 2024).
Unsupported: Firefox.

`text-box` needs no separate fallback. Keep the small `line-height` on fixed lockups too. It is a no-op under `text-box` and keeps gaps tight where unsupported, at the cost of gaps scaling with each line font size.

### For `text-wrap: balance`

Baseline status for text-wrap: balance: Widely available since 2024-05-13.
Supported: Chrome 114 (May 2023), Edge 114 (Jun 2023), Firefox 121 (Dec 2023), Safari 17.5 (May 2024).

### For `text-fit`

Support for text-fit: Limited availability.
Supported: Chrome 150 (Jun 2026), Edge 150 (Jul 2026).
Unsupported: Firefox, Safari.

Forced-line fallback: measure each line at base size and scale by its ratio to the container, with the same cap.

```css
@supports not (text-fit: grow) {
  .lockup > span {
    /* Shrink-wrap each line so its width is the text width */
    width: fit-content;
    /* --text-fit-scale is measured by the script; the cap mirrors the text-fit percentage */
    font-size: min(var(--text-fit-scale, 1) * 1em, 300%);
  }
}
```

```js
if (!CSS.supports('text-fit', 'grow per-line-all')) {
  const fit = lockup => {
    const lines = [...lockup.querySelectorAll(':scope > span')];
    // Unscale first: on a refit, offsetWidth would otherwise include the previous scale
    for (const line of lines) line.style.removeProperty('--text-fit-scale');
    // MANDATORY: all reads, then all writes. Interleaving them (e.g. reading
    // lockup.clientWidth inside the write loop) forces one reflow per line.
    const scales = lines.map(line => lockup.clientWidth / line.offsetWidth);
    lines.forEach((line, i) => line.style.setProperty('--text-fit-scale', scales[i]));
  };
  // Refit on resize and font load
  for (const lockup of document.querySelectorAll('.lockup')) {
    new ResizeObserver(() => fit(lockup)).observe(lockup);
  }
}
```

Free lines have no faithful fallback: breaks are unknown until layout. Progressively enhance to a balanced heading with a fluid base size such as `clamp(2rem, 1rem + 5cqi, 5rem)`. In a mixed lockup, the script still fits forced lines; a wrapping block measures container-wide, keeping scale 1 and getting only the fluid base size.

If text fitting is critical, consider a JS library (e.g. `fitty`), loaded only if `text-fit` is unsupported.
