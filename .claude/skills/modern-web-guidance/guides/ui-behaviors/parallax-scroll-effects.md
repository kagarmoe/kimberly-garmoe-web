# Build a Parallax Effect on Scroll

Parallax on scroll moves layers at different speeds as the user scrolls, creating depth: foreground appears faster than background. Use CSS Scroll-Driven Animations to link animations to container scroll position.

## How to implement

To create basic parallax effect:

1.  **Create wrapper element:** Groups parallax layers. It is not scrollable, so clip overflow. Give it `height` matching one layer.

    ```html
    <div class="wrapper">
      …
    </div>
    ```

    ```css
    .wrapper {
      overflow: clip;
      height: 100vh; /* Height of one of the layers of the parallax */
    }
    ```

2.  **Declare layers:** Add layers moving at different speeds.

    ```html
    <div class="wrapper">
      <div class="layer">LAYER 0</div>
      <div class="layer">LAYER 1</div>
      <div class="layer">LAYER 2</div>
      …
    </div>
    ```

3.  **Add translate animation:** Define a CSS animation changing layers `transform`. Typically use `translateY` for vertical movement.

    ```css
    @keyframes parallax {
      from {
        transform: translateY(700px);
      }
    }
    ```

4.  **Set up `view-timeline`:** Create `view-timeline` on wrapper and apply it to layers to link animation to scroll.

    ```css
    .wrapper {
      view-timeline: --wrapper;
    }

    .layer {
      animation: parallax linear both;
      animation-timeline: --wrapper;
    }
    ```

5.  **Stagger animations:** Use **staggering in keyframes** or **staggering `animation-range`.**

    Use **staggering in keyframes** when layers share a timeline and range but need distinct travel (simplest for fixed count). Use **staggering `animation-range`** for different enter/exit thresholds across a long container.

    Both can use hardcoded values or the `sibling-index()`/`sibling-count()` implementation. Hardcoded is easiest for few layers; `sibling-index()`/`sibling-count()` suits many.

    *   **Staggering in keyframes:**

        With **hardcoded values**, define a custom property per layer for its parallax offset.

        ```css
        .layer:nth-child(1) { --offset: 100px; }
        .layer:nth-child(2) { --offset: 200px; }
        .layer:nth-child(3) { --offset: 300px; }

        @keyframes parallax {
          from {
            transform: translateY(var(--offset));
          }
        }
        ```

        With **`sibling-index()`**, use `sibling-index()` to return the child index among siblings and calculate staggering automatically.

        ```css
        @keyframes parallax {
          from {
            transform: translateY(calc(100px * sibling-index()));
          }
        }
        ```

    *   **Staggering `animation-range`:**

        With **hardcoded values**, set `animation-range` boundaries per layer.

        ```css
        .layer:nth-child(1) { animation-range: entry 25% exit 50%; }
        .layer:nth-child(2) { animation-range: entry 25% exit 75%; }
        .layer:nth-child(3) { animation-range: entry 25% exit 100%; }
        ```

        With **`sibling-index()` and `sibling-count()`**, calculate the range from total layers (`sibling-count()`).

        ```css
        .layer {
          animation-range: entry 25% exit calc(100% / sibling-count() * sibling-index());
        }
        ```

## Example code

```css
@keyframes parallax {
  from {
    transform: translateY(calc(100px * sibling-index()));
  }
}

.wrapper {
  view-timeline: --wrapper;
}

.layer {
  animation: parallax linear both;
  animation-timeline: --wrapper;
}

@media (prefers-reduced-motion: reduce) {
  .layer {
    animation: none;
  }
}
```

Alternatively, use `animation-range` property for similar effect:

```css
@keyframes parallax {
  from {
    transform: translateY(700px);
  }
}

.wrapper {
  view-timeline: --wrapper;
}

.layer {
  animation: parallax linear both;
  animation-timeline: --wrapper;
  animation-range: entry 25% exit calc(100% / sibling-count() * sibling-index());
}

@media (prefers-reduced-motion: reduce) {
  .layer {
    animation: none;
  }
}
```

## Best Practices

Follow these best practices for smooth, accessible scroll-driven animations:

- **DO** include feature detection: Use `@supports ((animation-timeline: view()) and (animation-range: entry))` to check support and provide a fallback where missing.
  - Include the `(animation-range: entry)` check; it **MUST** filter out browsers with partial support.
  - **DO NOT** use `scroll-timeline-polyfill` for fallback; it is incomplete with many known issues.
  - If decorative, use Progressive Enhancement and **DO NOT** provide fallback.
- **DO** respect user preferences: Use `prefers-reduced-motion` to disable or reduce animations for users who prefer less motion.
- **DO** animate only performant CSS properties: Animate compositor-thread properties such as `transform` and `opacity`; animating `width` or `height` can cause performance issues.
- **DO** use correct declaration order: Declare `animation-timeline` and `animation-range` *after* the `animation` shorthand so it does not reset the timeline.

To set `animation-range`:

- **DO** give all layers same start offset, e.g. `entry 25%`
- **DO** give all layers different end offset using `sibling-count()` and `sibling-index()`, e.g. `exit calc(100% / sibling-count() * sibling-index())`.


## Browser support and fallback strategies

Baseline status for Scroll-driven animations: Newly available. It's been Baseline since 2026-10-27.
Supported by: Chrome 115 (Jul 2023), Edge 115 (Jul 2023), Firefox 159 (Oct 2026), and Safari 26 (Sep 2025).. Therefore, a fallback strategy is typically required.

For browsers without scroll-driven animations, recreate effects with a scroll listener (ScrollTimeline effects) or IntersectionObserver API (ViewTimeline effects).

In browsers with native scroll-driven animations, ALWAYS use native CSS implementation; it is more performant.

Not every effect can be recreated with fallbacks.

This fallback uses `IntersectionObserver` to track `.wrapper` visibility and updates layer `transform` from scroll position. The CSS `prefers-reduced-motion` query does not affect script inline styles, so the script checks it with `matchMedia()` and skips when reduced motion is preferred.

```js
// Fallback for browsers that don't support scroll-driven animations
// Like the CSS, it doesn't run when the user prefers reduced motion.
if (!CSS.supports('(animation-timeline: view()) and (animation-range: entry)') &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const wrapper = document.querySelector('.wrapper');
  const layers = document.querySelectorAll('.layer');

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        window.addEventListener('scroll', onScroll);
      } else {
        window.removeEventListener('scroll', onScroll);
      }
    });
  }, { threshold: 0 });

  observer.observe(wrapper);

  function onScroll() {
    const scrollY = window.scrollY;
    const wrapperRect = wrapper.getBoundingClientRect();
    const wrapperTop = wrapperRect.top + scrollY;
    const wrapperHeight = wrapperRect.height;
    const windowHeight = window.innerHeight;

    if (scrollY >= wrapperTop - windowHeight && scrollY <= wrapperTop + wrapperHeight) {
      const scrollPercent = (scrollY - (wrapperTop - windowHeight)) / (wrapperHeight + windowHeight);
      
      layers.forEach((layer, index) => {
        // This matches the effect as defined in the CSS example above.
        // Customize this further if needed.
        const initialTranslateY = 100 * index;
        const translateY = initialTranslateY * (1 - scrollPercent);
        layer.style.transform = `translateY(${translateY}px)`;
      });
    }
  }

  // Trigger onScroll once to set initial positions
  onScroll();
}
```
