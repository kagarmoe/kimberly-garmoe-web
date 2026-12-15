# Scrollytelling

Scrollytelling animates page elements as the user scrolls to tell a story or narrative. CSS Scroll-Driven Animations create these effects without JavaScript; scroll position, not time, controls them, staying in sync with scrolling.

## How to implement

To create a scrollytelling experience, you need two element sets: one to track scroll position and one to animate.

First, define a named `view-timeline` on the elements to track. They drive the animations.

```css
#tracked {
  section:nth-child(1){ view-timeline: --tl-1 block; }
  section:nth-child(2){ view-timeline: --tl-2 block; }
  section:nth-child(3){ view-timeline: --tl-3 block; }
  section:nth-child(4){ view-timeline: --tl-4 block; }
  section:nth-child(5){ view-timeline: --tl-5 block; }
}
```

Next, apply animations to the elements to animate. Link them to the timelines with `animation-timeline`.

```css
#animated {
  section {
    animation: animate-in auto linear both, animate-out auto linear forwards;
    animation-range: entry 25% cover 50%, exit 50% exit 75%;
  }

  section:nth-child(1){ animation-timeline: --tl-1; }
  section:nth-child(2){ animation-timeline: --tl-2; }
  section:nth-child(3){ animation-timeline: --tl-3; }
  section:nth-child(4){ animation-timeline: --tl-4; }
  section:nth-child(5){ animation-timeline: --tl-5; }
}
```

For `animation-timeline` to reference named timelines, they need the same scope. Use `timeline-scope` on a common ancestor (often `:root`) to make timelines available to all elements that need them.

```css
html {
  timeline-scope: --tl-1, --tl-2, --tl-3, --tl-4, --tl-5;
}
```

Finally, use `animation-range` to specify the timeline range where the animation runs. This controls when animations trigger and how they progress.

```css
#animated section {
  animation-range: entry 25% cover 50%, exit 50% exit 75%;
}
```

## Example code

```css
@supports ((animation-timeline: scroll()) and (animation-range: 0% 100%)) {
  html {
    timeline-scope: --tl-1, --tl-2, --tl-3, --tl-4, --tl-5;
  }

  #tracked {
    section:nth-child(1){ view-timeline: --tl-1 block; }
    section:nth-child(2){ view-timeline: --tl-2 block; }
    section:nth-child(3){ view-timeline: --tl-3 block; }
    section:nth-child(4){ view-timeline: --tl-4 block; }
    section:nth-child(5){ view-timeline: --tl-5 block; }
  }

  @keyframes animate-in {
    from { scale: 0.5; opacity: 0; transform: rotateY(-180deg); }
    to { transform: rotateY(0deg); }
  }
  @keyframes animate-out {
    to { translate: 100% 0; opacity: 0; }
  }

  #animated {
    section {
      animation: animate-in auto linear both, animate-out auto linear forwards;
      animation-range: entry 25% cover 50%, exit 50% exit 75%;
      backface-visibility: hidden;
    }

    section:nth-child(1){ animation-timeline: --tl-1; }
    section:nth-child(2){ animation-timeline: --tl-2; }
    section:nth-child(3){ animation-timeline: --tl-3; }
    section:nth-child(4){ animation-timeline: --tl-4; }
    section:nth-child(5){ animation-timeline: --tl-5; }
  }
}

/* MANDATORY Copy-Paste Safety: Disable continuous storytelling motion for sensitive users */
@media (prefers-reduced-motion: reduce) {
  #animated section {
    animation: none !important;
    opacity: 1 !important;
    transform: none !important;
  }
}
```

## Best Practices

Follow these practices for smooth, accessible scroll-driven animations:

- **DO** include feature detection: Not all browsers support scroll-driven animations. Use `@supports ((animation-timeline: scroll()) and (animation-range: 0% 100%))` to check support and provide a fallback.
  - Include the `(animation-range: 0% 100%)` check. It **MUST** filter out browsers with only partial support.
  - **DO NOT** use the `scroll-timeline-polyfill` package as a fallback. It is not feature complete and has many known issues.
  - If the animation is only decorative, use Progressive Enhancement and **DO NOT** provide a fallback.
- **DO** respect user preferences: Some users prefer less motion. Use `prefers-reduced-motion` to disable or reduce animations.
- **DO** animate only performant CSS properties: use properties handled by the compositor, such as `transform` and `opacity`. Animating `width` or `height` can cause performance issues.
- **DO** use the correct declaration order: With the `animation` shorthand, declare `animation-timeline` and `animation-range` *after* it so the shorthand does not reset the timeline.

When using the `view-timeline` property for a scroll-driven animation:

- **DO** use a CSS `<dashed-ident>` for the name.
- **OPTIONAL** be explicit about the axis: To track an axis other than the default `block` (such as in a horizontal scroller), use `view-timeline-axis`.
- **DO** make the lookup scope work: If the element declaring `view-timeline` is not a flat tree ancestor of the animated element, hoist the `view-timeline` name visibility with `timeline-scope` on a shared ancestor.

## Fallback strategies

Baseline status for Scroll-driven animations: Newly available. It's been Baseline since 2026-10-27.
Supported by: Chrome 115 (Jul 2023), Edge 115 (Jul 2023), Firefox 159 (Oct 2026), and Safari 26 (Sep 2025).

For browsers without scroll-driven animations, recreate effects with a fallback: usually a scroll listener (ScrollTimeline effects) or IntersectionObserver (ViewTimeline effects).

In browsers with native support, ALWAYS use the native CSS implementation because it is more performant.

Not every effect can be recreated with fallbacks.

For this use case, the script below applies the fallback. It uses an `IntersectionObserver` to track each `#tracked section` element's visibility and updates the corresponding `#animated section` `transform` property.

```js
const animatedSections = document.querySelectorAll('#animated section');
// The CSS only hides the sections once this class is set, so they stay visible if the script doesn't run
document.querySelector('#animated').classList.add('scroll-fallback');

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    const sectionIndex = Array.from(document.querySelectorAll('#tracked section')).indexOf(entry.target);
    if (sectionIndex !== -1) {
      const animatedSection = animatedSections[sectionIndex];
      // Reaches 1 once the section fills the viewport, even when it's taller than the viewport
      const ratio = Math.min(1, entry.intersectionRect.height / Math.min(entry.boundingClientRect.height, innerHeight));

      // Animate-in
      animatedSection.style.opacity = ratio;
      animatedSection.style.transform = `scale(${0.5 + ratio * 0.5}) rotateY(${-180 + ratio * 180}deg)`;

      // Animate-out
      if (ratio < 0.5) {
        animatedSection.style.translate = `${(0.5 - ratio) * 2 * 100}% 0`;
      } else {
        animatedSection.style.translate = '0 0';
      }
    }
  });
}, { threshold: Array.from({length: 101}, (_, i) => i / 100) });

document.querySelectorAll('#tracked section').forEach(section => {
  observer.observe(section);
});
```

And the accompanying CSS:

```css
#animated.scroll-fallback section {
  opacity: 0;
  transform: scale(0.5)  rotateY(-180deg);
  backface-visibility: hidden;
}

/* MANDATORY Copy-Paste Safety: Ensure content remains fully visible and legible for assistive technologies or users with motion sensitivities */
@media (prefers-reduced-motion: reduce) {
  #animated section {
    opacity: 1 !important;
    transform: none !important;
    translate: 0 0 !important;
  }
}
```

This fallback gives more accurate scroll-driven animation in browsers without native CSS support. The `IntersectionObserver` thresholds track scroll position more precisely for smoother animation.
