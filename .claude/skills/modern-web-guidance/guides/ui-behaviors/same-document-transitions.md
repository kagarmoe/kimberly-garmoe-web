# Same Document Transitions

## The Problem

Sites often offer multiple views of object, e.g. product list and detail page per product. Navigating between them feels disconnected: clicking thumbnail opens details, thumbnail disappears, and larger image appears instantly elsewhere. Users lose continuity between elements.

## The Solution

View Transitions API specifies element pairs in different states before and after transition. On `document.startViewTransition()` in Single Page Navigation (SPA), browser matches shared elements by unique `view-transition-name`. It calculates position, size, and style differences, then animates old to new state. This occurs in top layer, above high `z-index` elements.

## Implementation Guide

### Step 1: Wrap State Changes in `startViewTransition`

For Single-Page Applications (SPAs) or state changes, wrap DOM updates in `document.startViewTransition`. Browser snapshots current state, runs update, then snapshots new state.

```javascript
function navigate(view) {
  // MANDATORY: Wrap the update in startViewTransition
  document.startViewTransition(() => updateDOM(view));
}
```

### Step 2: Assign Shared Transition Names

Use `view-transition-name` to tell browser which elements to morph. Name can be anything except `none`. MANDATORY: no more than 1 element before and after may have given `view-transition-name`. With 2 or more sharing name, DOM updates immediately without transition.

Use multiple `view-transition-name`s for multiple element pairs, e.g. product image and title with separate transitions.

List items cannot all share one name. SPA can solve this two ways:

1. Dynamic detail page: Give each list item unique `view-transition-name`, then apply that name to matching detail element when selected:

```css
/* In the list view, give each */
#product-1 { view-transition-name: p1 }
#product-2 { view-transition-name: p2 }
#product-3 { view-transition-name: p3 }
```

```js
function updateDOM(clickedTransitionName){
  const hero = document.getElementById("hero");
  hero.style.viewTransitionName = clickedTransitionName;
}
```

2. Dynamic list item: Give detail element `view-transition-name`, apply it to selected list item, and remove it when returning to list.

Detail `#hero` and selected list `.thumbnail` share `view-transition-name`.

```css
#hero{
  view-transition-name: hero;
}
.thumbnail.selected {
  view-transition-name: hero;
}
```

On thumbnail click, prepare list view by adding `.selected` (assigning `view-transition-name`) and make DOM changes before starting transition.

Then call `document.startViewTransition()` and apply changes to move detail to list view.

After returning to list, clean up view transition classes to prevent next-navigation errors. Do cleanup after `finished` promise resolves.

```javascript
// Function called when a thumbnail is clicked
function goFromListToDetail(e){
  e.currentTarget.classList.add("selected");
  const hero = document.getElementById("hero");
  const bgColor = getComputedStyle(e.currentTarget).backgroundColor;
  hero.style.background = bgColor;

  // Trigger the transition, checking for support
  if (!document.startViewTransition) {
    document.body.classList.add("detail");
    // MANDATORY Accessibility Routing: Route focus to the newly revealed heading to announce context and preserve logical tab flow
    document.getElementById("detail-heading")?.focus();
    return; // MANDATORY: End function execution if view transitions are not supported.  
  }
  const transition = document.startViewTransition(() => {
    document.body.classList.add("detail");
  });
  // MANDATORY Accessibility Routing: Route focus after the view transition resolves
  transition.finished.finally(() => {
    document.getElementById("detail-heading")?.focus();
  });
}

// Function called when navigating from detail back to list view
function goFromDetailToList() {
  if (!document.startViewTransition) {
    document.body.classList.remove("detail");
    document.getElementById("list-heading")?.focus();
    return;
  }
  const transition = document.startViewTransition(() => {
    document.body.classList.remove("detail");
  });
  // Clean up the list view and route focus
  transition.finished.finally(() => {
    // Route focus back to list view
    document.getElementById("list-heading")?.focus();
    // Remove selected classList to remove view-transition-names
    document.querySelectorAll(".selected").forEach(
      (element) => {
        element.classList.remove("selected");
      },
    );
  });
}
```

Choice depends on use case: dynamic list item needs less repeated CSS but more manual JS cleanup.

### Step 3: Fix Aspect Ratio "Stretching"

By default browser cross-fades old and new snapshots in group stretched to fit both. When transitioning text, set its width to `fit-content` in both views for stable aspect ratio.

```css
#list-page .title {
  width: fit-content;
}

#detail-page #title {
  width: fit-content;
}
```

When transitioning elements that change aspect ratio, set old and new pseudo-element height to 100% of `::view-transition-pair()`.

```css
::view-transition-old(hero),
::view-transition-new(hero){
  height: 100%;
}
```

Pseudo-elements are snapshots of live elements, so `object-fit` and `object-position` give more control.

## Best Practices

-   DO NOT add too many transitions. Use shared elements only for primary tracked content (e.g., hero images, headings).
-   DO remove temporary `view-transition-name` values after transitions to avoid side effects on future transitions.
-   DO NOT transition elements with active animations. Transitions use snapshots, so animations appear paused.
-   DO respect reduced motion with `prefers-reduced-motion`.
-   MANDATORY Accessibility Routing: View transitions morph layouts but do not manage programmatic focus. If focus stays on hidden or removed element, it is abandoned, leaving keyboard and assistive technology users without context. Shift focus to updated page heading or view container (with `tabindex="-1"`) immediately after DOM updates or when transition's `finished` promise resolves.

```css
@media (prefers-reduced-motion: reduce) {
  ::view-transition-group(*),
  ::view-transition-old(*),
  ::view-transition-new(*) {
    animation: none !important;
  }
}
```

## Fallback Strategies

Baseline status for View transitions: Newly available. It's been Baseline since 2025-10-14.
Supported by: Chrome 111 (Mar 2023), Edge 111 (Mar 2023), Firefox 144 (Oct 2025), and Safari 18 (Sep 2024).

View Transitions is designed for progressive enhancement. Unsupported browsers run DOM update immediately without animation.

```javascript
function navigate(){
  if (!document.startViewTransition) {
    // Fallback: Just update the DOM
    updateDOM();
  } else {
    document.startViewTransition(() => updateDOM());
  }
}
```
