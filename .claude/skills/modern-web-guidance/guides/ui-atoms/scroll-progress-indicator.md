# Build a Scroll Progress Indicator

A scroll progress indicator shows progress through a scrollable document or container. As the user scrolls, a visual element updates to show position and remaining content.

## How to implement

To create a scroll progress indicator, you need two things:

1.  An element as the progress bar. It is usually `position: fixed` or `position: absolute` so it stays in view while scrolling.
2.  An animation linked to the scroll position.

Here’s how:

-   First, create an HTML element for the progress bar. Style it as needed.
-   Next, define a CSS `@keyframes` animation that scales the progress bar. A common approach scales from `scaleX(0)` to `scaleX(1)`.
-   Finally, apply the animation to the progress bar and set `animation-timeline` to a scroll-timeline. This drives the animation from the nearest ancestor scroller's scroll position.

## Example code

This code grows `#progress` on scroll with an anonymous scroll-timeline from the `scroll()` function.

```css
@media (prefers-reduced-motion: no-preference) {
  @supports ((animation-timeline: scroll())) {
    @keyframes grow-progress {
      from { transform: scaleX(0); }
      to { transform: scaleX(1); }
    }

    #progress {
      position: fixed;
      left: 0; top: 0;
      width: 100%; height: 1em;
      background: red;

      transform-origin: 0 50%;
      animation: grow-progress auto linear;
      animation-timeline: scroll();
    }
  }
}
```

Because of its DOM location, `scroll()` tracks its nearest ancestor scroller in the `block` direction, here the root scroller.

```html
<body>
  <div id="progress"></div>
</body>
```

This code grows `#progress` on scroll with a named scroll-timeline from the `scroll-timeline` property.

```css
@media (prefers-reduced-motion: no-preference) {
  @supports ((animation-timeline: scroll())) {
    @keyframes grow-progress {
      from { transform: scaleX(0); }
      to { transform: scaleX(1); }
    }

    :root {
      scroll-timeline: --tl block;
    }

    #progress {
      position: fixed;
      left: 0; top: 0;
      width: 100%; height: 1em;
      background: red;

      transform-origin: 0 50%;
      animation: grow-progress auto linear;
      animation-timeline: --tl;
    }
  }
}
```

## Best Practices

Follow these practices for smooth, accessible scroll-driven animations:

- **DO** include feature detection: Not all browsers support scroll-driven animations. Use `@supports (animation-timeline: scroll())` to check support and provide a fallback.
  - **DO NOT** use the `scroll-timeline-polyfill` package as a fallback. It is not feature complete and has many known issues.
  - If the animation is only decorative, use Progressive Enhancement and **DO NOT** provide a fallback.
- **DO** keep purely decorative indicators out of assistive technology reading flows: an empty CSS-only element needs nothing extra. If it contains text or images, apply `aria-hidden="true"`.
- **DO** respect user preferences: Some users prefer less motion. Use `prefers-reduced-motion` to disable or reduce animations.
- **DO** animate only performant CSS properties: use properties handled by the compositor, such as `transform` and `opacity`. Animating `width` or `height` can cause performance issues.
- **DO** use the correct declaration order: With the `animation` shorthand, declare `animation-timeline` *after* it so the shorthand does not reset the timeline.

When using `scroll()` for a scroll-driven animation:

- **OPTIONAL** be explicit about the scroller: To target a scroller other than the nearest ancestor, use `scroll(root)` or `scroll(self)`.
  - If `root`, `nearest`, or `self` are not sufficient, use a named scroll-timeline.
- **OPTIONAL** be explicit about the axis: To track an axis other than the default `block` (such as in a horizontal scroller), use `scroll(block)` or `scroll(inline)`.

When using the `scroll-timeline` property for a scroll-driven animation:

- **DO** use a CSS `<dashed-ident>` for the name.
- **OPTIONAL** be explicit about the axis: To track an axis other than the default `block` (such as in a horizontal scroller), use `scroll-timeline-axis`.
- **DO** make lookup scope work: If the element declaring `scroll-timeline` is not a flat tree ancestor of the animated element, hoist its name visibility with `timeline-scope` on a shared ancestor.

## Fallback strategies

Baseline status for Scroll-driven animations: Newly available. It's been Baseline since 2026-10-27.
Supported by: Chrome 115 (Jul 2023), Edge 115 (Jul 2023), Firefox 159 (Oct 2026), and Safari 26 (Sep 2025).

For browsers without scroll-driven animations, recreate effects with a fallback: usually a scroll listener (ScrollTimeline effects) or IntersectionObserver (ViewTimeline effects).

In browsers with native support, ALWAYS use the native CSS implementation because it is more performant.

Not every effect can be recreated with fallbacks.

For this use case, the script below applies the fallback. It uses a scroll listener to track the root element scroll position and updates the progress bar `transform` property.

```html
<script>
  if (!CSS.supports('animation-timeline', 'scroll()')) {
    const progress = document.querySelector('#progress');

    window.addEventListener('scroll', () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const scrolled = window.scrollY;
      const progressPercentage = (scrolled / scrollable);

      progress.style.transform = `scaleX(${progressPercentage})`;
    });
  }
</script>
```
