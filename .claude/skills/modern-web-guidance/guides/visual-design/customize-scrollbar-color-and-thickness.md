# Customize the color or thickness of a scrollbar

Customize scrollbars with `scrollbar-color` and `scrollbar-width`.

*   **`scrollbar-color`**: Takes two `<color>` values: first for the thumb (moving part), second for the track (fixed background).
*   **`scrollbar-width`**: `auto` (default), `thin` (thinner), or `none` (hides scrollbar but keeps scrolling).

## Apply `scrollbar-color` and `scrollbar-width`

MANDATORY: Use `scrollbar-color` and `scrollbar-width` on scrollable container.

Give the thumb 3:1 contrast against the track, and against the container where the track may be transparent (e.g. macOS overlay scrollbars), so users see the thumb and scroll position (WCAG 1.4.11 Non-text Contrast).

With `scrollbar-color`, use CSS variables for separate thumb and track colors, especially with fallbacks.

```css
.scroller {
  --scrollbar-thumb: var(--color-neutral-70);
  --scrollbar-track: var(--color-neutral-90);

  scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track);
}
```

## Fallback strategies

Baseline status for scrollbar-width: Newly available. It's been Baseline since 2024-12-11.
Supported by: Chrome 121 (Jan 2024), Edge 121 (Jan 2024), Firefox 64 (Dec 2018), and Safari 18.2 (Dec 2024).

### Fallbacks & browser support for scrollbar-color

Baseline status for scrollbar-color: Newly available. It's been Baseline since 2025-12-12.
Supported by: Chrome 121 (Jan 2024), Edge 121 (Jan 2024), Firefox 64 (Dec 2018), and Safari 26.2 (Dec 2025).

Feature is progressive enhancement and does not always need fallbacks.

If styling is important and user Baseline target is "Baseline Widely Available" or earlier, include non-standard `::-webkit-scrollbar` pseudo-elements as fallbacks.

Place legacy fallbacks after the base rule inside `@supports not (scrollbar-color: auto)` to prevent conflicts with native WebKit selectors. If you set `scrollbar-width: thin` on the container, also reset `scrollbar-width: auto` on the same selector inside `@supports not (scrollbar-color: auto)`, so browsers supporting `scrollbar-width` without `scrollbar-color` do not suppress `::-webkit-scrollbar` styling.

Color custom properties cascade to legacy WebKit selectors automatically. Do NOT duplicate them.

```css
/* Legacy fallback for WebKit/Blink browsers */
@supports not (scrollbar-color: auto) {
  .scroller {
    /* Reset scrollbar-width: thin (if set) so it does not disable
       ::-webkit-scrollbar in browsers without scrollbar-color */
    scrollbar-width: auto;
  }

  .scroller::-webkit-scrollbar {
    /* Must define a base size (e.g., 8px for thin or 12px for default) for custom colors to render in WebKit */
    width: 12px;
    height: 12px;
  }

  .scroller::-webkit-scrollbar-thumb {
    background: var(--scrollbar-thumb);
  }

  .scroller::-webkit-scrollbar-track {
    background: var(--scrollbar-track);
  }
}
```
