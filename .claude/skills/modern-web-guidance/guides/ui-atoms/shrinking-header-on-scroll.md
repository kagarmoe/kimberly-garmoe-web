# Shrinking header on scroll

A shrinking header on scroll is a common UI pattern: a fixed header at the top smoothly transitions to a smaller size as the user scrolls down. It maximizes screen space for main content while keeping essential navigation or branding accessible. CSS scroll-driven animations achieve this declaratively and performantly by linking an animation to the document scroll position.

## How to implement

Here is how to create a shrinking header on scroll:

1.  Create a fixed header: Start with a header fixed to the top of the page with a predefined height.

    ```html
    <header>HEADER</header>
    ```

    ```css
    header {
      position: fixed;
      height: 200px;
      top: 0;
      left: 0;
      right: 0;
    }
    ```

2.  Define the shrink animation: Create a CSS animation that changes header height.

    ```css
    @keyframes shrink {
      to {
        height: 50px;
      }
    }
    ```

3.  Apply the animation and scroll timeline: Attach the animation to the header and use `scroll()` to link it to the document scroll position.

    ```css
    header {
      animation: shrink auto linear both;
      animation-timeline: scroll(block root);
    }
    ```

4.  Set the `animation-range`: Specify the scroll distance over which the animation occurs. E.g., shrink the header over the first 150 pixels of scrolling with `animation-range: 0px 150px;`.

    ```css
    header {
      animation-range: 0px 150px;
    }
    ```

If you use `position: sticky` on the header, set `scroll-padding-top` so focused elements aren't displayed under sticky content. Set `scroll-padding-top` to the sticky element height, so focused controls remain visible below the sticky content. This meets WCAG 2.4.11 Focus Not Obscured, so focused controls aren't completely obscured. You can animate `scroll-padding-top` on the same `scroll-timeline` used to shrink the header, keeping it aligned with visual updates.

Tip: To prevent the header from obscuring following content, add `padding-top` to the `body` (or main content container) equal to the initial header height.

Tip: To keep page contents scrolling in sync with the shrinking header, set `animation-range-end` to the difference between start and end sizes. The animation then completes exactly when the header reaches its final size. In this demo, the header shrinks from `200px` to `50px`, so `animation-range-end` is `150px`.

## Example code

```css
@keyframes shrink {
  to {
    height: 50px;
  }
}

header {
  animation: shrink auto linear both;
  animation-timeline: scroll(block root);
  animation-range: 0px 150px;
}
```

## Best Practices

Follow these practices for smooth, accessible scroll-driven animations:

- DO include feature detection. Not all browsers support scroll-driven animations. Use `@supports ((animation-timeline: scroll()) and (animation-range: 0% 100%))` to check support and provide a fallback.
  - Include the `(animation-range: 0% 100%)` check to filter browsers with only partial support.
  - DO NOT use the `scroll-timeline-polyfill` package for fallback; it isn't feature complete and has many known issues.
  - If the animation is only decorative, use Progressive Enhancement and DO NOT provide a fallback.
- DO respect user preferences. Some users prefer less motion. Use the `prefers-reduced-motion` media query to disable or reduce animations for them.
- DO animate only performant CSS properties. For the smoothest animations, animate properties handled by the browser compositor thread, like `transform` and `opacity`. Animating properties like `width` or `height` can cause performance issues.
- DO use the correct declaration order. With the `animation` shorthand, declare `animation-timeline` and `animation-range` *after* it so the shorthand doesn't reset the timeline.

With `scroll()`:

- OPTIONAL specify the scroller when not targeting the nearest ancestor scroller: use `scroll(root)` or `scroll(self)`.
  - When `root`, `nearest`, or `self` aren't sufficient, use a named scroll-timeline.
- OPTIONAL specify the tracked axis when not targeting the default `block` axis (such as in a horizontal scroller): use `scroll(block)` or `scroll(inline)`.

For this use case:

- The animated element MUST not be `position: static` or `position: relative` when using percentages in `animation-range`.
  - These elements are "in-flow". Shrinking them as you scroll shrinks the total scroll distance and changes the computed value of, e.g., `10%` into the scroll.

## Browser support and fallback strategies

Scroll-driven animations: Newly available since 2026-10-27.
Supported by: Chrome 115 (Jul 2023), Edge 115 (Jul 2023), Firefox 159 (Oct 2026), and Safari 26 (Sep 2025).. Therefore, a fallback strategy is typically required.

For browsers without scroll-driven animations, use a fallback to recreate the effects. Fallbacks typically use a scroll listener (for ScrollTimeline effects) or the IntersectionObserver API (for ViewTimeline effects).

When supported, ALWAYS use the native CSS implementation for better performance.

Not every effect can be recreated with fallbacks.

For this use case, this script applies the fallback for browsers without scroll-driven animations. It uses a scroll listener to track document scroll over `150px` and updates header height accordingly.

```js
// Fallback for browsers that don't support scroll-driven animations
if (!CSS.supports('(animation-timeline: scroll()) and (animation-range: 0% 100%)')) {
  const header = document.querySelector('header');

  const initialHeight = 200;
  const finalHeight = 50;
  const scrollDistance = 150;

  window.addEventListener('scroll', () => {
    const scrollY = window.scrollY;
    const scrollPercent = Math.min(1, scrollY / scrollDistance);
    const newHeight = initialHeight - (initialHeight - finalHeight) * scrollPercent;

    header.style.height = `${newHeight}px`;
  });
}
```
