# Adapt scrollbar to high-contrast preferences

Users who enable high-contrast modes in their operating system or browser expect UI elements (like scrollbars) to be very legible. They often rely on stark foreground-background separation, not subtle grays or theme colors.

This guide explains how to use `@media (prefers-contrast: more)` CSS media feature to enforce high-contrast scrollbar styling.

## Enhance Legibility

When you customize scrollbars with `scrollbar-color` or custom variables, provide explicit override for high-contrast modes. This helps when your primary application theme uses lower-contrast scrollbars for aesthetics. Default thumb still needs at least 3:1 contrast against track (WCAG 1.4.11 Non-text Contrast).

Use `@media (prefers-contrast: more)` block to define dark, distinct colors for thumb and track.

```css
/* Define default standard colors as variables */
.scroller {
  --scrollbar-thumb: #707070;
  --scrollbar-track: #f1f1f1;

  scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track);
}

/* Provide clear, high-contrast overrides */
@media (prefers-contrast: more) {
  .scroller {
    /* Use extremely distinct colors like solid black against white */
    --scrollbar-thumb: #000000;
    --scrollbar-track: #ffffff;
  }
}
```

### Issues to be aware of when using scrollbar-color

- Do NOT animate or transition `scrollbar-color`. [WebKit bug](https://bugs.webkit.org/show_bug.cgi?id=311752) causes scrollbar flicker each time `scrollbar-color` changes.
- Any computed `scrollbar-width` other than `auto` (`thin` or `none`), or computed `scrollbar-color` other than `auto` (including inherited `scrollbar-color`), disables legacy `::-webkit-scrollbar` pseudo-elements on element.
- With overlay scrollbars (e.g. macOS default), `scrollbar-color` styles thumb while scrolling, but track may stay transparent. Ensure thumb color has sufficient contrast against both track color and scrollable container's background. Don't rely on track to frame thumb.

## Fallbacks & Browser Support

### Fallbacks & browser support for scrollbar-color

Baseline for scrollbar-color: Newly available since 2025-12-12.
Supported by: Chrome 121 (Jan 2024), Edge 121 (Jan 2024), Firefox 64 (Dec 2018), and Safari 26.2 (Dec 2025).

This feature is progressive enhancement and does not always need fallbacks.

If styling is important and user's Baseline target is "Baseline Widely Available" or earlier, SHOULD include non-standard `::-webkit-scrollbar` pseudo-elements as fallbacks.

Place legacy fallbacks after base rule in `@supports not (scrollbar-color: auto)` block. This prevents conflicts between standard properties and legacy WebKit selectors in browsers support both natively. If you set `scrollbar-width: thin` on scrollable container, reset `scrollbar-width: auto` on same selector inside `@supports not (scrollbar-color: auto)`. Browsers support `scrollbar-width` without `scrollbar-color` then don't suppress `::-webkit-scrollbar` styling.

Custom properties define colors cascade to legacy WebKit selectors automatically. You do NOT need to duplicate them.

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
