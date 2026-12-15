# Visually Stable Mixed Fonts

Mixed font families can have different x-heights (lowercase letter height), making one font look smaller or larger and causing poor legibility and layout shifts.

Use `font-size-adjust` to normalize visual text size. It adjusts font size with a font metric, usually x-height.

### Implementation Steps

1.  **MANDATORY**: Apply `font-size-adjust` where font consistency is critical. Examples are web-font containers and mixed-font blocks.
2.  **MANDATORY**: Use the `from-font` keyword to match nested font sizes to the primary font proportions.
3.  **MANDATORY**: Use a numeric aspect-ratio value for `font-size-adjust` (e.g., `font-size-adjust: 0.5`) to normalize proportions when theme fonts have different proportions.

### Example: Normalizing x-height automatically

`from-font` is the most robust method: it extracts the x-height aspect ratio from the first available font and applies it to child element fonts.

```css
.content-area {
  font-family: "MyCustomWebFont";
  /* Automatically extract and apply x-height ratio from MyCustomWebFont */
  font-size-adjust: from-font;
}
.content-area span{
  font-family: "MyOtherCustomWebFont"
}
```

### Example: Specifying a specific x-height

If the adjusted font is not a child of the base font, specify an x-height value.

```css
.theme{
  font-family: Verdana, sans-serif;
}
.theme.alternate{
  font-family: Times;
  /* Set to the aspect ratio (x-height / font-size) of the primary font */
  font-size-adjust: 0.51;
}
```

### Fallback strategies

Baseline status for font-size-adjust: Newly available. It's been Baseline since 2024-07-25.
Supported by: Chrome 127 (Jul 2024), Edge 127 (Jul 2024), Firefox 118 (Sep 2023), and Safari 17 (Sep 2023).

**MANDATORY**: Browsers without `font-size-adjust` support render fonts at their natural `font-size`. Provide a valid fallback for these browsers with a `@supports` block:

- Use `@supports not (font-size-adjust: from-font)` to detect support and provide fallback styles (e.g., adjusted line-height or font-size).
- Choose fonts with x-heights similar to the primary font.
- Apply specific `font-size` and `line-height` overrides to alternate and nested font families.

```css
/* Feature detection for font-size-adjust */
@supports not (font-size-adjust: from-font) {
  .content-area {
    /* Manual adjustment for browsers without support (if needed) */
    line-height: 1.6;
    font-size: 1.2rem;
  }
}
```
