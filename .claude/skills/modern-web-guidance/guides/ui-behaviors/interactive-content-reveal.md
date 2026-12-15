# Interactive Content Reveal

Add performant reveal effects with CSS masks and registered custom properties. Register gradient stops with `@property` and follow the pointer with minimal JavaScript.

## Implementation

### 1. Register Custom Properties
Register gradient stop variables with `@property` to interpolate them smoothly; this gives the browser the data type for transitions. Pointer-position properties need no transition, so do not register them.

```css
/* Register the spotlight inner and outer sizes to enable interpolation */
 @property --inner-size{
  syntax: "<length-percentage>";
  inherits: true;
  initial-value: 0px;
}
@property --outer-size{
  syntax: "<length-percentage>";
  inherits: true;
  initial-value: 0px;
}
```

### 2. Define the Masking Layer
Apply `mask-image` to the element to reveal with a `radial-gradient` referencing the registered properties.

```css
.reveal-layer {
  /* Only transition the size properties, NOT the position variables */
  transition: --inner-size 0.2s ease-in-out, --outer-size 0.2s ease-in-out;  

  /* The spotlight is defined by the transparent center of the mask */
  mask-image: radial-gradient(
    circle at var(--mouse-x) var(--mouse-y),
    black var(--inner-size, 0%),
    transparent var(--outer-size, 0%)
  );

  /* Ensure the mask doesn't repeat if the element is large */
  mask-repeat: no-repeat;

  /* Make the mask layer non-interactive */
  pointer-events: none;
}

/* Update the gradient stops when hovering the interactive container (inherits into .reveal-layer; .reveal-layer itself has pointer-events: none) */
.container:hover {
  --inner-size: 100px;
  --outer-size: 120px;
}
```

### 3. Update Coordinates with JavaScript
Update position variables on `pointermove`. Position updates immediately; size properties expand or contract smoothly.

```javascript
const container = document.querySelector('.container');
// Store the container's bounding rect
let rect = container.getBoundingClientRect();
// Update the rect when the container is resized
const resizeObserver = new ResizeObserver(()=>{
  rect = container.getBoundingClientRect();
})
resizeObserver.observe(container);

container.addEventListener('pointermove', (e) => {
  // Calculate position as a percentage of the container.
  const x = ((e.clientX - rect.left) / rect.width) * 100;
  const y = ((e.clientY - rect.top) / rect.height) * 100;

  // Update the position properties
  container.style.setProperty('--mouse-x', `${x}%`);
  container.style.setProperty('--mouse-y', `${y}%`);
});
```

### 4. Accessibility and Interaction
**MANDATORY Accessibility Guarantee:** This pattern reveals a visual spotlight on pointer interaction. You MUST keep all underlying content fully visible, legible, and independently keyboard-reachable by default in the underlying layout. Use the spotlight layer only as a non-essential enhancement for pointer users; never obscure or gate essential content from keyboard-only or assistive technology users.

* **Pointer Events:** Set `pointer-events: none` on the mask overlay so clicks and touches pass through to controls underneath.
* **Reduced Motion Override:** Disable smooth transition interpolation for users requesting reduced motion.

```css
/* MANDATORY Copy-Paste Safety: Disable transition scaling for motion-sensitive users */
@media (prefers-reduced-motion: reduce) {
  .reveal-layer {
    transition: none !important;
  }
}
```

At high zoom, all underlying content must stay reachable. Content using this pattern must:

* Scale up to 200% with browser zoom without loss of functionality.
* Be visible and operable without two-dimensional scrolling at 400% zoom in a 1280 by 1024 CSS pixel viewport.

Transitions must not flash more than three times per second.

## Fallback strategies

Baseline status for Registered custom properties: Newly available. It's been Baseline since 2024-07-09.
Supported by: Chrome 85 (Aug 2020), Edge 85 (Aug 2020), Firefox 128 (Jul 2024), and Safari 16.4 (Mar 2023).

### Non-registered Property Fallback
Browsers with `mask-image` but no `@property` still show the spotlight, but movement jumps on and off because they cannot interpolate values inside a `radial-gradient`. Provide `var()` fallback values.

```css
.reveal-layer {
  mask-image: radial-gradient(
    circle at var(--mouse-x) var(--mouse-y),
    /* Use fallback values when using the `var()` function for browsers that don't get an initial value from the @property registration. */
    black var(--inner-size, 0%),
    transparent var(--outer-size, 0%)
  );
}
```

Baseline status for Masks: Widely available. It's been Baseline since 2023-12-07.
Supported by: Chrome 120 (Dec 2023), Edge 120 (Dec 2023), Firefox 53 (Apr 2017), and Safari 15.4 (Mar 2022).

### Basic Mask Support

Without CSS masking support:
1. **Prefixed property:** Use `-webkit-mask-image` for broader browser support.
2. **Progressive Enhancement:** Design the base UI fully functional and legible without the reveal effect, for effects that add flair but are not required to read content.
