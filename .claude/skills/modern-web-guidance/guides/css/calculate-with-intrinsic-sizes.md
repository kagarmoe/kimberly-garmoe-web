# Calculate With Intrinsic Sizes

`calc-size()` performs math on intrinsic keywords such as `auto`, `min-content`, and `fit-content`. **MANDATORY**: Use `calc-size()` only to modify an intrinsic size with a calculation or constraint. For simple keyword animations (e.g. `0` to `auto`), use `interpolate-size: allow-keywords`.

## Implementation Steps

1. **Identify the Intrinsic Basis**: Choose the intrinsic keyword (`auto`, `min-content`, etc.) for the calculation base.
2. **Define Constraints**: Use CSS math functions such as `clamp()`, `min()`, or `max()` in the second argument to enforce design constraints.
3. **MANDATORY: Provide a Fallback**: Declare a standard sizing keyword or length immediately before the `calc-size()` property so unsupported browsers keep functional layout.
4. **Apply Logical Properties**: Prefer logical properties such as `inline-size` or `block-size` to respect the document writing mode.
5. **Optional: Progressive Enhancement**: Wrap complex layout or animations in `@supports (inline-size: calc-size(auto, size + 0px))` for capable browsers.

## Basic Syntax

```css
/* calc-size(<calc-size-basis>, <calc-sum>) — mathematical operations on intrinsic sizing keywords */
.element {
  /* MANDATORY: Always provide a fallback for browsers that do not support calc-size() */
  inline-size: min-content;
  
  /* DO: Use calc-size to modify an intrinsic basis with a calculation or function */
  inline-size: calc-size(min-content, size + 2rem);
}
```

### Valid Basis Arguments (`<calc-size-basis>`)
The first argument sets the base size.

**Standard Keywords:**
- `auto`: default element sizing.
- `min-content`: smallest size without overflow.
- `max-content`: size fitting all content on one line.
- `fit-content`: equivalent to `clamp(min-content, auto, max-content)`.
- `content`: valid only in `calc-size()` within `flex-basis`.

**Special Arguments:**
- `any`: generic basis for unknown intrinsic type or nested calculations.
- Nested `calc-size()`: multi-step or conditional calculations.
- `<calc-sum>`: length, percentage, or math expression (e.g. `100px`, `20%`). With a fixed basis, **`size` is still available** (only in the second argument) and resolves to the basis value.

**MANDATORY**: `size` is **not valid** in the first argument (`<calc-size-basis>`); it is a local variable referring to the basis only in the second argument (`<calc-sum>`).

### Valid Calculation Arguments (`<calc-sum>`)
The second argument is the math expression.
- Uses `size` for the basis value.
- `size` is optional; omitting it resolves to a fixed value ignoring the basis.
- Supports operators (`+`, `-`, `*`, `/`).
- Supports math functions `clamp()`, `min()`, `max()`, `round()`.
- **MANDATORY**: Only a **single** intrinsic size value (the basis) is allowed per calculation; you cannot mix keywords in one `calc-size()` call.

## Use Cases

### Animating to and from Intrinsic Sizes
A length (e.g. `0px`) and an intrinsic keyword (e.g. `auto`) cannot interpolate by default; `calc-size()` makes the keyword interpolatable.

#### Choosing the Right Tool for Animations
- **MANDATORY: Use `interpolate-size: allow-keywords`**: for simple animations to or from intrinsic sizes (e.g. `height: 0` to `height: auto`) with no math. Ideally apply via `:root`.

  ```css
  :root {
    /* Best practice: Enable keyword interpolation globally */
    interpolate-size: allow-keywords;
  }

  .item {
    height: 0;
    visibility: hidden;
    transition: height 0.3s ease, visibility 0.3s;
  }

  .item.open {
    /* Simple interpolation from 0 to auto now works without calc-size() */
    height: auto;
    visibility: visible;
  }
  ```

- **Use `calc-size()`**: ONLY for math on an intrinsic size during a transition (e.g. adding padding or clamping).

```css
.accordion-content {
  display: block;
  overflow: hidden;
  /* MANDATORY: Fallback value for closed state */
  block-size: 0;
  /* Removes the closed content from the accessibility tree and the tab order;
     transitioning visibility keeps it visible until the panel finishes closing */
  visibility: hidden;
  transition: block-size 0.3s ease-out, visibility 0.3s;
}

.accordion-content.open {
  /* MANDATORY: Fallback value for open state */
  block-size: auto;

  /* 
    DO: Use calc-size(auto, ...) to enable animation from 0 to the element's 
    intrinsic size while doing a calculation (in this case, adding a space of 2rem).
  */
  block-size: calc-size(auto, size + 2rem);
  visibility: visible;
}
```

**MANDATORY**: Collapsing to zero size (`block-size: 0` or `height: 0`) hides content only visually: screen readers still read it, and links and controls stay in the tab order. Set `visibility: hidden` on closed and `visibility: visible` on open states, and transition `visibility` so content stays visible until closed.

**MANDATORY**: Direct interpolation between two intrinsic keywords is impossible; one transition end must be a length or percentage.

#### Respecting User Motion Preferences
Size animations over large areas can disrupt users with vestibular disorders. **MANDATORY**: Respect `prefers-reduced-motion`: disable motion, reduce duration, or replace layout shifts with subtle opacity transitions.

```css
.accordion-content {
  opacity: 0;
  visibility: hidden;
  transition: block-size 0.3s ease, opacity 0.3s ease, visibility 0.3s;
}

.accordion-content.open {
  opacity: 1;
  visibility: visible;
}

@media (prefers-reduced-motion: reduce) {
  .accordion-content {
    /* 
       EXAMPLE: Replacing disruptive layout animations with a subtle fade-in.
       Setting the block-size instantly and transitioning opacity 
       provides a clear state change without large-scale motion.
    */
    transition: opacity 1.5s ease;
  }

  .accordion-content.open {
    /* Jump the size instantly */
    block-size: auto;
  }
}
```

### Applying Constraints to Intrinsic Sizes
Use `calc-size()` with any CSS math function (`min()`, `max()`, `clamp()`, `round()`) to keep an intrinsic size within design boundaries.

```css
.dynamic-container {
  /* MANDATORY: Always provide a fallback for browsers that do not support calc-size() */
  inline-size: fit-content;

  /* 
    DO: Establish a dynamic size based on content, while:
    1. Enforcing boundaries using CSS math functions (min, clamp, etc.)
    2. Modifying the intrinsic size with fixed or relative offsets
  */
  inline-size: calc-size(fit-content, min(size + var(--extra-space), var(--max-allowed)));
}
```

## Critical Considerations

- **Percentage Pitfalls**: Percentages in `<calc-sum>` resolve against the **container's size**, not `size`. For example, `calc-size(auto, size + 10%)` adds 10% of the *parent's* width to `auto`, possibly causing unexpected results or overflow.
- **Calculations requirement**: **MANDATORY**: Use `interpolate-size: allow-keywords` instead of `calc-size()` for simple animations (e.g. `0` to `auto`). Use `calc-size()` only when layout needs dynamic math on the intrinsic base.
- **Performance Note**: Animating box model properties such as `inline-size` or `block-size` triggers expensive layout recalculation. Use `calc-size()` mainly for layout-critical elements without viable non-layout alternatives.

## Fallback strategies

Browser support for calc-size(): Limited availability.
Supported by: Chrome 129 (Sep 2024) and Edge 129 (Sep 2024).
Unsupported in: Firefox and Safari.

Browser support for interpolate-size: Limited availability.
Supported by: Chrome 129 (Sep 2024) and Edge 129 (Sep 2024).
Unsupported in: Firefox and Safari.

`calc-size()` and `interpolate-size` are **progressive enhancements**. Unsupported browsers ignore them and layout stays functional; intrinsic animations jump instead of transitioning. Always provide a standard keyword or length fallback.

```css
.element {
  /* Fallback for browsers that don't support calc-size() */
  inline-size: fit-content; 
  /* Modern browsers will override the fallback */
  inline-size: calc-size(fit-content, size + 2rem);
}
```

### Animation and Transition Fallbacks
Without `calc-size()` or `interpolate-size`, transitions with intrinsic sizing keywords fail to interpolate.

- **Graceful Degradation**: the default is an "instant jump" between states (e.g. `0` to `auto`); layout stays functional.
- **Enhanced Experience**: Use `@supports` for complex layout logic or styling that requires smooth intrinsic animations.
- **Avoid JS-based measurements**: Measuring elements in JavaScript to animate dimensions is often unnecessary and causes layout thrashing; prefer the native "instant jump".

For animations, the fallback is an instant jump to the final size. Detect support in CSS or JavaScript:

```css
/* CSS Feature Detection */
@supports (inline-size: calc-size(auto, size + 0px)) {
  .element {
    /* Apply advanced logic only when supported */
  }
}
```

```javascript
/* JavaScript Feature Detection */
if (CSS.supports('inline-size', 'calc-size(auto, size + 0px)')) {
  // Apply advanced sizing or animations
}
```
