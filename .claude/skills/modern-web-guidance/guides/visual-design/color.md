# Color

## Accessible color

**Don't use color alone to show a UI component or state**: Use iconography/shape to differentiate. Do not mark success/errors ONLY with color; use icons or text (WCAG 1.4.1 Use of Color).

```html
<!-- Good: Denotes state without colors alone -->
<div class="error-msg">
  <span aria-hidden="true"></span>
  <span>The password entered was invalid.</span>
</div>
```

### Contrast

- **Minimum contrast standards**: Keep 4.5:1 for normal text and 3:1 for large text (at least 24px, or 18.66px bold) or icons (WCAG 1.4.3 Contrast (Minimum) for text, WCAG 1.4.11 Non-text Contrast for icons).
- **Ensure non-text contrast standards**: Keep at least 3:1 for UI component boundaries and states (WCAG 1.4.11 Non-text Contrast).
  - Includes visual elements forming a boundary or showing a UI component (e.g. input borders): borders, backgrounds, box-shadows, underlines.
  - Includes visual elements showing active states (e.g. checkbox checkmarks, switch thumbs, custom focus indicators).
  - **Caveat**: 3:1 non-text contrast can challenge minimalistic designs. Soft gradients or subtle inset/outset shadows soften boundaries while meeting accessibility.
- **Use `prefers-contrast` only when warranted**: `@media (prefers-contrast: more)` strengthens low-contrast accents (e.g. subtle borders, muted secondary text) that already meet minimums; it does not fix failing defaults and reaches only users who enabled the setting. Most baseline-contrast sites do not need it.

### Light and dark color schemes

- **Support light and dark color schemes**: Honor `@media (prefers-color-scheme: dark)` and pair it with `color-scheme` so form controls, scrollbars, and other UA surfaces match.
See `dark-mode` (via `npx -y modern-web-guidance@latest retrieve "dark-mode"`) for more details.

### Forced Colors Mode

- **Support Forced Colors Mode**: In Forced Colors Mode (High Contrast on Windows), the browser overrides author colors with system keywords and removes `box-shadow`, `text-shadow`, gradient backgrounds, and possibly `border-image`. `url()` background images may be removed or keep non-contrasting colors. Define system color fallbacks for color tokens with `@media (forced-colors: active)`.
- **Use `forced-color-adjust: none` only where color is essential information** (syntax highlighter, color picker swatch); **DON'T** use it only for aesthetics. For text elements, set text and background colors to a pair meeting the minimums above: a transparent background shows what is behind it, usually system `Canvas` (light or dark).
- **Don't rely on `background-image`, `box-shadow`, or `border-image` for borders, separators, or state**: In forced colors they disappear or keep non-contrasting colors (and often disappear in print). If unavoidable, provide a forced-colors alternative such as `outline` or `border` with system color keywords (`CanvasText`, `LinkText`, `ButtonText`, `Highlight`, `GrayText`, etc.).

## Generating tints

Before generating tints dynamically, check for an existing predefined design token; it gives designers control and consistency.

If you need to generate lighter or darker colors dynamically:
- **DO NOT** just adjust lightness in `oklch`/`oklab` or `lch`/`lab`, e.g. `oklab(from var(--primary) 0.9 a b)`. Theoretically correct, but browsers do not yet implement gamut mapping, so the result is unpredictable.
- `color-mix()` with white or black (default `in oklab` unless another space is needed) stays in gamut but over-desaturates, producing washed-out tints and shades. Never use `in oklch` with neutrals: it adds no benefit, and Chromium bug 565837690 makes low-chroma colors (`chroma < 0.02`) resolve to `0deg` (magenta-red), yielding an unintended reddish or pink tint.
- You MAY combine lightness adjustment with other methods (e.g. `color-mix(in oklab, oklch(from var(--primary) 0.9 c h), white 30%)`) for balance. Avoid lightness adjustment above 30%.
