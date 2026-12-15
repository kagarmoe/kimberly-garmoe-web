# Individual Transform Properties

The `transform` property applies multiple transformations in order, but changing one requires re-specifying the whole chain, making animation or transition of one transformation tricky.

The individual CSS transform properties (`translate`, `rotate`, `scale`) apply transformations independently of `transform`. This makes it simpler to override one transformation, e.g. on `:hover`.

### Key Implementation Details

Individual transform properties always apply in a fixed order, regardless of CSS order:
1. `translate`
2. `rotate`
3. `scale`
4. `transform` (applied last)

If you require a different order (e.g., scaling *before* rotating), continue using `transform` property functions.

Transform functions don't override individual transform properties. E.g., `scale: 2; transform: scale(3);` scales by 2x, then by 3x, for a total of 6x.

### Preventing Unexpected Changes in Stacking Contexts and Containing Blocks

`transform` and individual transform properties affect page layout and rendering and can cause unexpected z-index or anchor positioning behavior. MANDATORY: If an element may have a transform during a state change like `:hover`, transition, or animation, apply an identity transformation to the base element. This keeps its stacking context and containment from changing when a transform applies.

```css
.element{
  /* MANDATORY: Apply identity transformations for properties that will
     change on state changes (like :hover). This prevents unexpected layout
     or z-index shifts caused by creating a new stacking context only on hover. */
  translate: 0px;
  rotate: 0deg;
  scale: 1;
}
.element:hover{
  translate: 10px 10px;
  rotate: 20deg;
  scale: 0.8;
}
```

### Independent Animation and Transitions

The main benefit's overlapping animations or transitions on different properties without conflict.

```css
.card {
  /* Define independent animations that don't overwrite each other */
  animation: float 3s infinite ease-in-out;
  
  /* Transition only the scale property for hover states */
  transition: scale 0.3s ease;

  /* Establish the base scale to prevent a sudden stacking context shift when transitioning on hover. */
  scale: 1;
}

.card:hover {
  /* Only the scale changes; the 'float' animation (translate) continues uninterrupted */
  scale: 1.05;
}

@keyframes float {
  0%, 100% { translate: 0 0; }
  50% { translate: 0 -10px; }
}
```

### Fallback strategies

Individual transform properties: Widely available since 2022-08-05.
Supported by: Chrome 104 (Aug 2022), Edge 104 (Aug 2022), Firefox 72 (Jan 2020), Safari 14.1 (Apr 2021), and Safari iOS 14.5 (Apr 2021).

For browsers without individual transform properties, use `transform`. Modifying one part in another state requires re-declaring the entire transform stack.

```css
.element {
  /* Base transform */
  transform: translate(100px, 0) rotate(45deg);
  /* Specify the identity for the scale property. */
  scale: 1;
}

@supports not (translate: 0px) {
  .element:hover {
    /* Fallback: Must repeat translate and rotate even if only scale changes */
    transform: translate(100px, 0) rotate(45deg) scale(1.1);
  }
}

@supports (translate: 0px) {
  .element:hover {
    /* Modern: Only declare the change */
    scale: 1.1;
  }
}
```
