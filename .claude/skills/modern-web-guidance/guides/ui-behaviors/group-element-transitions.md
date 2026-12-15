# Smoothly rearrange cards, lists, and groups of elements on add, remove, or reorder

Transitions maintain context when items are added, removed, or rearranged. View transitions animate between element states using a unique `view-transition-name`. `view-transition-class` defines shared behavior once in CSS instead of per name, keeping stylesheets maintainable and animations consistent.

## Implementation steps

1. Assign unique names and a shared class

   Each element tracked individually during a transition needs a unique `view-transition-name`.

   ```html
   <!-- Mandatory: Each element must have a unique view-transition-name -->
   <li style="view-transition-name: item-1" class="item">Item 1</li>
   <li style="view-transition-name: item-2" class="item">Item 2</li>
   ```

   To apply shared styles, also assign a `view-transition-class`.

   ```css
   .item {
     view-transition-class: list-item;
   }
   ```

2. Define the shared transition logic

   Use `::view-transition-group()` targeting a `view-transition-class` to apply animation styles to all group members.

   ```css
   /* Targets any view transition group that has the 'list-item' view-transition-class */
   ::view-transition-group(.list-item) {
     /* Duration and non-linear easing are examples; customize with any ease* keyword, cubic-bezier(), or multi-stop linear() curve */
     animation-duration: 0.5s;
     animation-timing-function: ease-in-out;
   }

   /* Handle accessibility by respecting motion preferences */
   @media (prefers-reduced-motion: reduce) {
     /* Disable all group transitions, including the default `root` group. */
     ::view-transition-group(*),
     ::view-transition-old(*),
     ::view-transition-new(*) {
       animation: none !important;
     }
   }
   ```

3. Define entry and exit animations (when adding or removing items)

   Use `:only-child` for transitions on added or removed elements. `::view-transition-new()` and `::view-transition-old()` are children of `::view-transition-image-pair()`, so an element is added or removed if it's the only child. Entry effects typically ease out (e.g. `ease-out`) so added items decelerate; exit effects ease in (e.g. `ease-in`) so removed items accelerate away.

   ```css
   /* A `::view-transition-new()` element is the only child if it wasn't present before the view transition, so it is an added element. */
   ::view-transition-new(.list-item):only-child {
     animation-name: slide-in;
     /* Override the duration inherited from ::view-transition-group(.list-item) if desired (example value) */
     animation-duration: 1s;
     /* Entry effects typically ease out as the element settles into place */
     animation-timing-function: ease-out;
   }
   /* A `::view-transition-old()` element is the only child if it isn't present after the view transition, so it is a removed element. */
   ::view-transition-old(.list-item):only-child {
     animation-name: slide-out;
     /* Override the duration inherited from ::view-transition-group(.list-item) if desired (example value) */
     animation-duration: 1s;
     /* Exit effects typically ease in as the element leaves */
     animation-timing-function: ease-in;
   }

   @keyframes slide-in {
     from {
       translate: -100vw 0;
     }
   }
   @keyframes slide-out {
     to {
       translate: -100vw 0;
     }
   }
   ```

4. Trigger the transition

   Wrap the DOM update in `document.startViewTransition()`. The browser captures the old state, performs the update, and animates to the new state.

   ```javascript
   function updateList(newData) {
     document.startViewTransition(() => {
       // All DOM changes inside this callback will be transitioned
       render(newData);
     });
   }
   ```

5. Maintain interactivity of non-transitioned elements

   View transitions overlay and animate DOM snapshots, so elements aren't interactive during the transition. For untransitioned interactive elements, disable pointer events on the view transitions to restore interactivity.

   ```css
   ::view-transition {
     /* Non-transitioned elements below the view transitions remain interactive */
     pointer-events: none;
   }
   ```

   By default `:root` has a view transition named `root`, enabling full-page transitions. With no root changes, this animates between two identical, non-interactive snapshots. Since only specific elements transition, disable the `root` transition.

   ```css
   :root {
     /* Disable the root transition because we are only transitioning specific elements. */
     view-transition-name: none;
   }
   ```

## Fallback strategies

### View transitions

View transitions: Newly available since 2025-10-14.
Supported by: Chrome 111 (Mar 2023), Edge 111 (Mar 2023), Firefox 144 (Oct 2025), and Safari 18 (Sep 2024).

View Transitions are a progressive enhancement. If `document.startViewTransition` is unsupported, run the DOM update immediately for a functional, non-animated experience:

```javascript
if (document.startViewTransition) {
  document.startViewTransition(() => updateDOM());
} else {
  // Fallback: Perform the update without animation
  updateDOM();
}
```

### `view-transition-class`

view-transition-class: Newly available since 2025-10-14.
Supported by: Chrome 125 (May 2024), Edge 125 (May 2024), Firefox 144 (Oct 2025), and Safari 18.2 (Dec 2024).

Browsers that don't recognize `view-transition-class` or `::view-transition-group(.class)` ignore those CSS rules while still running the DOM update (and any base view transition if supported).
