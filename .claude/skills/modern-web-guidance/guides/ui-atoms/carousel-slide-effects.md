# Build Carousel Slide Effects

Carousel slide effects animate each slide as it enters, centers, and exits the scrollport during scroll. Slides can fade, rotate, or scale. Unlike simple entry/exit animations, this uses one continuous animation across the scrollport.

## How to implement



1.  Create a scroller: This contains the carousel slides; this example uses `overflow-x: scroll` for horizontal scrolling. If slides contain no focusable elements, give the scroller `tabindex="0"` and an accessible name, because not every browser makes scroll containers keyboard-focusable. The name needs a role supporting one: `<ul>` already has `list`, but `<div>` needs one, e.g. `role="region"`.

    ```html
    <!-- The slides contain no focusable elements, so the scroller takes focus itself. The label is an example. -->
    <ul class="scroller" tabindex="0" aria-label="Slides">
      <li class="entry">1</li>
      <li class="entry">2</li>
      <li class="entry">3</li>
      …
    </ul>
    ```

    ```css
    .scroller {
      overflow-x: scroll;
    }
    ```

Optionally, add `scroll-snap-type: x mandatory` on the scroller and `scroll-snap-align: center` on slides to snap to the center state when scrolling stops.

2.  Define the animation: Create a CSS animation for slide states across the scrollport. You can define keyframes for any part; e.g. a `50%` keyframe for center slides. Here `scale` grows slides near center and shrinks them away.

    ```css
    @keyframes animate {
      0% {
        scale: 0.5;
      }
      50% {
        scale: 1;
      }
      100% {
        scale: 0.5;
      }
    }
    ```

3.  Apply the animation and `view-timeline`: Attach the animation to the carousel slides and link it to a `view-timeline` that tracks the element as it scrolls through the container.

    ```css
    .scroller > * {
      animation: animate auto linear both;
      animation-timeline: view(inline);
    }
    ```

By default, `view()` tracks the element on the `block` axis. To track the `inline` axis, use `view(inline)`.

## Example code

This code animates horizontal scroller items on scroll with an anonymous view-timeline:

```css
/* Scale values are examples; customize with performant properties such as transform, scale, or opacity */
@keyframes animate {
  0% {
    scale: 0.5;
  }

  50% {
    scale: 1;
  }

  100% {
    scale: 0.5;
  }
}

/* Only runs the effect when the user has no reduced-motion preference */
@media (prefers-reduced-motion: no-preference) {
  /* Include (animation-range: entry) to exclude browsers with partial scroll-driven animation support */
  @supports ((animation-timeline: view()) and (animation-range: entry)) {
    .scroller > * {
      /* Applies the animation using an `auto` duration */
      animation: animate auto linear both;
      /* Sets the animation timeline to use an anonymous view progress timeline, tracking the element's progress through the scroller on the inline axis */
      animation-timeline: view(inline);
    }
  }
}
```

This code animates horizontal scroller items on scroll with a named view-timeline:

```css
/* Scale values are examples; customize with performant properties such as transform, scale, or opacity */
@keyframes animate {
  0% {
    scale: 0.5;
  }

  50% {
    scale: 1;
  }

  100% {
    scale: 0.5;
  }
}

/* Only runs the effect when the user has no reduced-motion preference */
@media (prefers-reduced-motion: no-preference) {
  /* Include (animation-range: entry) to exclude browsers with partial scroll-driven animation support */
  @supports ((animation-timeline: view()) and (animation-range: entry)) {
    /* This creates a named view-timeline on each carousel item. The timeline is used to drive the animation that is applied on the same element. */
    .scroller > * {
      /* Applies the animation using an `auto` duration */
      animation: animate auto linear both;
      /* Defines a named view progress timeline, tracking the element's progress through the scroller on the inline axis */
      view-timeline: --item inline;
      /* Sets the animation timeline to use the named view progress timeline defined above */
      animation-timeline: --item;
    }
  }
}
```

## Best Practices



- DO include feature detection. Not all browsers support scroll-driven animations. Use `@supports ((animation-timeline: view()) and (animation-range: entry))` to check support and provide a fallback.
  - Include the `(animation-range: entry)` check to filter browsers with only partial support.
  - DO NOT use the `scroll-timeline-polyfill` package for fallback; it isn't feature complete and has many known issues.
  - If the animation is only decorative, use Progressive Enhancement and DO NOT provide a fallback.
- DO respect user preferences: use `prefers-reduced-motion` to disable or reduce animations for users who prefer less motion.
- DO animate only performant CSS properties. For smooth animations, animate compositor-thread properties like `transform` and `opacity`; `width` or `height` can hurt performance.
- DO use the correct declaration order. With the `animation` shorthand, declare `animation-timeline` and `animation-range` *after* it so the shorthand doesn't reset the timeline.

Use an anonymous `view()` timeline by default when the animated element is the tracked element, so you don't name every timeline. Use a named `view-timeline` when multiple elements reuse one timeline (avoiding duplicate timelines) or when reaching across the DOM, like animating descendants or non-ancestors via `timeline-scope` when `view()` or `scroll(nearest)` doesn't suffice.

With `view()`:

- OPTIONAL state the tracked axis when not targeting the default `block` axis (such as in a horizontal scroller): use `view(block)` or `view(inline)`.

With the `view-timeline` property:

- DO use a CSS `<dashed-ident>` name (e.g. `view-timeline: --my-custom-name`)
- OPTIONAL state the axis when not targeting default `block` (such as in a horizontal scroller): use `view-timeline-axis`.
- DO make the scope work: when the element declaring `view-timeline` isn't a flat tree ancestor of the animated element, hoist visibility of the `view-timeline` name with `timeline-scope` on a shared ancestor.

## Browser support and fallback strategies

Scroll-driven animations: Newly available since 2026-10-27.
Supported by: Chrome 115 (Jul 2023), Edge 115 (Jul 2023), Firefox 159 (Oct 2026), and Safari 26 (Sep 2025).

A fallback strategy is typically required.

For browsers without scroll-driven animations, recreate effects with a scroll listener (for ScrollTimeline) or IntersectionObserver (for ViewTimeline).

When supported, ALWAYS use the native CSS implementation for better performance.

Not every effect can be recreated with fallbacks.

This script applies the fallback for browsers without scroll-driven animations. It uses the Web Animations API (`Element.animate()`) to create a paused animation per item, listens to scroller `scroll`, and updates each animation `currentTime` from item scroll progress. Since CSS `prefers-reduced-motion` doesn't affect script animations, it checks `matchMedia()` and runs only without a reduced-motion preference.

```js
// Fallback for browsers that don't support scroll-driven animations
// Like the CSS, it only runs when the user has no reduced-motion preference.
if (!CSS.supports('(animation-timeline: view()) and (animation-range: entry)') &&
    matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  const scroller = document.querySelector('.scroller');
  const entries = document.querySelectorAll('.entry');

  // Create a map to store animations
  const animations = new Map();

  entries.forEach(entry => {
    const animation = entry.animate(
      {
        scale: ['0.5', '1', '0.5']
      },
      {
        duration: 1, // We'll control the time ourselves
        fill: 'both'
      }
    );
    animation.pause();
    animations.set(entry, animation);
  });

  // Update animations on scroll
  const tick = () => {
    const scrollerRect = scroller.getBoundingClientRect();

    entries.forEach(entry => {
      const animation = animations.get(entry);
      if (!animation) return;

      const entryRect = entry.getBoundingClientRect();
      const progress = (entryRect.left + entryRect.width / 2 - scrollerRect.left) / scrollerRect.width;

      animation.currentTime = progress;
    });
  };
    
  scroller.addEventListener('scroll', tick);
  tick();
}
```
