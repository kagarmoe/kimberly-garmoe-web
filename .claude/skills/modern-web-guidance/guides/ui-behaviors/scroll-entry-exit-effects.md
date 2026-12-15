# Add entry and exit effects to elements as they enter or exit the scrollport

Entry and exit effects animate elements as they enter or leave viewport. Use them to fade element in as it scrolls into view, or scale it down as it scrolls out.

## How to implement

Combine these CSS properties in steps:

1.  Create separate `@keyframes` for entry and exit. Entry animation applies as element enters viewport; exit applies as it leaves.

    ```css
    @keyframes slide-in {
      from { transform: translateX(-100%); }
    }
    @keyframes slide-out {
      to { transform: translateX(100%); }
    }
    ```

2.  Attach both keyframes to element with multiple animations in `animation`.

    -   Give entry `animation-fill-mode` of `backwards` to apply its initial state before animation starts.
    -   Give exit `forwards` to keep its final state after animation completes.

    ```css
    .animated-element {
      animation:
        slide-in auto linear backwards,
        slide-out auto linear forwards;
    }
    ```

3.  Create View Timeline and link it to animations. View Timeline tracks element's visibility in viewport. Create one with `view()` and apply it with `animation-timeline`.

    ```css
    .animated-element {
      animation-timeline: view();
    }
    ```

    By default `view()` tracks on `block` axis; for `inline` axis, use `view(inline)`.

4.  Limit animations to `entry` and `exit` ranges. `animation-range` selects which timeline part animation runs on.

    -   `entry` covers first entering viewport until fully visible.
    -   `exit` covers starting to leave until completely hidden.

    ```css
    .animated-element {
      animation-range: entry, exit;
    }
    ```

    Alternatively, centralize both phases in one `@keyframes` block using `<timeline-range-name>` selectors (`entry 0%`, `entry 100%`, `exit 0%`, `exit 100%`) with `animation-fill-mode: both`, instead of two `@keyframes` rules plus `animation-range: entry, exit`. Use separate `@keyframes` to reuse and compose standalone animations (such as shared `fade-in` and `fade-out`); use one rule to keep element's entry and exit logic in one place.

## Example code

This animates direct scroller children on scroll with anonymous view-timeline:

```css
@media (prefers-reduced-motion: no-preference) {
  @supports ((animation-timeline: view()) and (animation-range: entry)) {
    @keyframes grow {
      from {
        scale: 0.5;
      }
    }
    @keyframes shrink {
      to {
        scale: 0.5;
      }
    }

    .scroller > * {
      animation:
        grow auto linear backwards,
        shrink auto linear forwards;
      animation-timeline: view(inline);
      animation-range: entry, exit;
    }
  }
}
```

As elements enter scrollport, `grow` plays; as they leave, `shrink` plays.

This gives same visual result with named view-timeline:

```css
@media (prefers-reduced-motion: no-preference) {
  @supports ((animation-timeline: view()) and (animation-range: entry)) {
    @keyframes grow {
      from {
        scale: 0.5;
      }
    }
    @keyframes shrink {
      to {
        scale: 0.5;
      }
    }

    .scroller > * {
      view-timeline: --tl inline;
      animation:
        grow auto linear backwards,
        shrink auto linear forwards;
      animation-timeline: --tl;
      animation-range: entry, exit;
    }
  }
}
```

You can also express same effect in one `@keyframes` rule with timeline-range selectors (`both` fill mode; no element `animation-range` override needed):

```css
@media (prefers-reduced-motion: no-preference) {
  @supports ((animation-timeline: view()) and (animation-range: entry)) {
    @keyframes grow-and-shrink {
      entry 0% {
        scale: 0.5; /* Example value */
      }
      /* Explicitly set the resting state across the middle (`contain`) phase so the element doesn't interpolate straight from entry 0% to exit 100% */
      entry 100%,
      exit 0% {
        scale: 1;
      }
      exit 100% {
        scale: 0.5;
      }
    }

    .scroller > * {
      animation: grow-and-shrink auto linear both;
      animation-timeline: view(inline);
    }
  }
}
```

## Best Practices

Follow these practices for smooth, accessible scroll-driven animations:

- DO include feature detection: not all browsers support scroll-driven animations. Use `@supports ((animation-timeline: view()) and (animation-range: entry))` and provide fallback where unsupported.
  - `(animation-range: entry)` check MUST be included to filter out browsers with partial support.
  - DO NOT use `scroll-timeline-polyfill` as fallback; it is not feature complete and has many known issues.
  - If animation is only decorative, use Progressive Enhancement and DO NOT provide fallback.
- DO respect user preferences: use `prefers-reduced-motion` to disable or reduce animations for users who prefer less motion.
- DO animate performant CSS properties: for smoothest animation, use properties handled by compositor thread, such as `transform` and `opacity`. Animating `width` or `height` can cause performance issues.
- DO use correct declaration order: with `animation` shorthand, declare `animation-timeline` and `animation-range` *after* it so shorthand does not reset them.

Use anonymous `view()` timeline by default when animated element is tracked element, so you need not name each timeline. Use named `view-timeline` when multiple elements share one timeline (avoiding duplicate timelines) or when reaching across DOM (such as animating descendants or non-ancestors via `timeline-scope` when `view()` or `scroll(nearest)` is insufficient).

With `view()`:

- OPTIONAL state tracked axis explicitly: when not targeting default `block` (such as in horizontal scroller), use `view(block)` or `view(inline)`.

With `view-timeline`:

- DO use CSS `<dashed-ident>` for name.
- OPTIONAL state tracked axis explicitly: when not targeting default `block` (such as in horizontal scroller), use `view-timeline-axis`.
- DO ensure lookup scope works: when element declaring `view-timeline` is not flat tree ancestor of animated element, hoist visibility of its name with `timeline-scope` on shared ancestor.

## Browser support and fallback strategies

Baseline status for Scroll-driven animations: Newly available. It's been Baseline since 2026-10-27.
Supported by: Chrome 115 (Jul 2023), Edge 115 (Jul 2023), Firefox 159 (Oct 2026), and Safari 26 (Sep 2025).

For unsupported browsers, recreate visual effects. Fallbacks typically use scroll listener (for ScrollTimeline effects) or IntersectionObserver API (for ViewTimeline effects).

Where browsers support scroll-driven animations natively, ALWAYS use native CSS implementation; it is more performant.

Note: not every effect can be recreated with fallbacks.

For this use case, this script provides fallback: it uses `IntersectionObserver` to track visibility of each `.scroller > *` element and updates its `scale` from `intersectionRatio`. CSS `prefers-reduced-motion` query does not affect inline styles script sets, so script checks `matchMedia()` and runs only when user has no reduced-motion preference.

```html
<script>
  // Like the CSS, the fallback only runs when the user has no reduced-motion preference.
  if (!CSS.supports('(animation-timeline: view()) and (animation-range: entry)') &&
      matchMedia('(prefers-reduced-motion: no-preference)').matches) {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          // This matches the effect as defined in the CSS example above.
          // Customize this further if needed.
          entry.target.style.scale = 0.5 + entry.intersectionRatio * 0.5;
        }
      },
      {
        threshold: Array.from({ length: 101 }, (_, i) => i / 100),
      }
    );

    document.querySelectorAll('.scroller > *').forEach((el) => {
      observer.observe(el);
    });
  }
</script>
```
