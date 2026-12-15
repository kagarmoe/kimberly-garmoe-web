# Typography

## Overall best practices

- Use unitless numbers for `line-height` (e.g., `1.5`) so it scales when font-size inherits.
- Use `overflow-wrap: break-word` (or `anywhere`) for long URLs.
- DON'T use `px` for font-size. Use `rem` to honor the user's browser font-size preference (root font size), or `em`/percentages for contextual sizing.
- DON'T set a fixed `height` or `block-size` on text-containing elements such as buttons, badges, tabs, and cards. Let content set the height; use `min-block-size` if you need a minimum. Then text does not overflow or clip when users increase text spacing to line height 1.5, paragraph spacing 2em, letter spacing 0.12em, and word spacing 0.16em (WCAG 1.4.12 Text Spacing requires no loss of content or functionality at these values).

## Readability

- Avoid long lines of text: Limit paragraph width to 80 characters.
- Avoid rivers of whitespace: Avoid `text-align: justify`; it can make text hard to read. If you must use it, add `hyphens: auto` to prevent excess space between words. `hyphens: auto` hyphenates only text whose language is declared with the `lang` attribute, such as `<html lang="en">`.
- Don't use ornate fonts: Omit cursive typefaces for main reading content.
- Don't rely on all-caps for emphasis: Prefer bold for visual emphasis. Use `<em>`/`<strong>` for semantic emphasis.
- Limit emphasis: it loses meaning when everywhere; apply it only where it changes how readers interpret content.
- Support user zoom preferences: Let users resize text to 200% without loss of content or functionality. Let text reflow at a 320 CSS px viewport width without horizontal scrolling (WCAG 1.4.10 Reflow). Avoid `white-space: nowrap` and fixed widths on running text. 

```css
body {
  line-height: 1.5;
  text-align: start; /* Supports LTR and RTL */
}
article {
  max-width: 60ch; /* Caps line length to ~80 characters for readability (1ch is the width of "0", which is wider than most characters) */
}
```

## Text wrapping

- Use `text-wrap: balance` for balanced headlines and headline-like content (e.g. `<th>`)
- Use `text-wrap: pretty` for long-form body text (paragraphs, blockquotes, etc.)
- Use either deliberately. DO NOT apply them to `*`; they have a performance cost.
- Avoid `text-wrap: balance` on elements with a visible box (backgrounds, borders, shadows, etc). It changes only wrapping within the width, not container width, which can leave empty space at the end.

## Responsive Typography

- DO combine viewport-relative and font-relative units in `clamp()` for font sizes that scale with viewport size within a range. Example: `clamp(2rem, 1rem + 5vw, 4rem)`. Adjust the ratio of viewport-relative and font-relative units to control how fast font-size changes. Use font-relative minimum and maximum values, with the maximum no more than 2.5 times the minimum. Viewport units do not grow on zoom, so text grows only after its minimum exceeds the viewport value. With a maximum no more than 2.5 times the minimum, browser zoom (up to 500%) can still resize text to 200% (WCAG 1.4.4 Resize Text requires text to resize up to 200% without loss of content or functionality).
- DON'T use `vw` alone for font-size without `clamp()`; it can make text too small or too large on extreme screens.