# Visually Stable Font Fallbacks

When web fonts load, they often replace a fallback font with different dimensions at the same `font-size`, causing "layout shift" (Cumulative Layout Shift) and illegible text if fallback lowercase letters (x-height) differ significantly from the preferred font.

`font-size-adjust` normalizes font size from a specific metric (usually x-height), so text occupies the same visual space regardless of active font.

## Implementation steps

### 1. Identify the aspect ratio of your preferred font
To normalize fallbacks, get the primary font's "aspect value" (lowercase-letter height to font-size ratio).

- **Automatic discovery (Recommended):** Use `from-font` so the browser extracts the ratio from your primary web font.
- **Manual calculation:** Provide the value directly for more precision (e.g., 0.545 for Verdana).

### 2. Apply font-size-adjust to the text container
Apply it to the element or a parent container. If the primary font fails or is loading, the fallback scales to match the primary font's visual size.

```css
.text-content {
  /* Define your font stack as usual */
  font-family: "MyWebFont", "Arial", sans-serif;
  font-size: 1rem;

  /* MANDATORY: Normalize the font size based on the primary font's x-height.
     This ensures that if 'Arial' is used as a fallback, it is scaled 
     to match the x-height of 'MyWebFont'. */
  font-size-adjust: from-font;
}
```

### 3. (Optional) Adjust for specific metrics
x-height is the default and most common metric, but you can normalize by others like `cap-height` (all-caps headers) or `ch-width` (monospaced fonts).

```css
h1 {
  /* Normalize based on the height of capital letters */
  font-size-adjust: cap-height from-font;
}
```

### 4. Verify visual stability
Verify `font-size-adjust` aligns the fallback: temporarily block the web font or edit `font-family` in browser DevTools and confirm text layout stays stable.

## Fallback strategies

font-size-adjust: Newly available, Baseline since 2024-07-25.
Supported: Chrome 127 (Jul 2024), Edge 127 (Jul 2024), Firefox 118 (Sep 2023), and Safari 17 (Sep 2023).

Without support, the font renders at default scale, which may cause layout shifts or readability changes during font swaps.

To mitigate without `font-size-adjust`, use `@font-face` descriptors `size-adjust`, `ascent-override`, and `descent-override` to tune fallback fonts manually; these are more complex to calculate than one `font-size-adjust` value.
