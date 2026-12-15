# Scoped Component Transitions

`document.startViewTransition()` attaches the `::view-transition` overlay to `:root`, blocking pointer events on the page, preventing concurrent transitions, and obscuring `position: fixed` headers or open `[popover]` elements (even with nested view transition groups to prevent overflow bleeding).

`element.startViewTransition()` on a component root scopes the transition to that DOM subtree: the `::view-transition` tree injects onto the element, preserving external stacking contexts and interactivity while letting multiple components transition concurrently.

## Implementation

### 1. Trigger a Scoped Transition

Call `element.startViewTransition()` on the component root container, not `document.startViewTransition()`. The element becomes the transition scope: only its subtree renders, only its rendering halts during the update callback, and the `::view-transition` overlay matches its size, shape, and stacking context.

### 2. Name Participating Elements

Assign `view-transition-name` to child elements inside the scope that should animate. Use `view-transition-name: match-element` on dynamic list items to derive each element's transition name from DOM node identity, or assign explicit names (unique only within the scope).

Names are isolated per scope, preventing collisions across components in different DOM parts. However, `view-transition-name`s can collide with names in nested scoped view transitions; add `view-transition-scope: all` to the child scope element.

### 3. Self-Participation and Overflow Clipping

The scope element automatically participates in its own view transition because the UA stylesheet applies `view-transition-name: root` and `view-transition-group: contain` to it. When the change affects the scope's geometry, it animates its own geometry with its children as part of the View Transition.

When the scope clips overflow (`overflow: hidden`, `scroll`, or `clip`), `::view-transition-group-children(root)` automatically applies `overflow: clip`, preventing transitioning children from bleeding outside component bounds.

> [!NOTE]
> Automatic overflow clipping applies only to the scope element itself (`root`). If a captured element inside the scope clips its own overflow and contains nested captured elements (e.g., a scrollable or clipped `<ul>` inside a `.card`), use Nested View Transition Groups to keep nested elements clipped to their outer captured container:
>
> ```css
> .card ul {
>   height: 200px;
>   overflow-y: auto;
>   view-transition-name: match-element;
>   view-transition-group: contain;
>   view-transition-class: list;
> }
>
> ::view-transition-group-children(.list) {
>   overflow: clip;
> }
> ```

### 4. Concurrent and Nested Transitions

Separate component subtrees can run `element.startViewTransition()` concurrently without skipping each other. Active scopes get `view-transition-scope: all` in the UA stylesheet so internal `view-transition-name` values do not leak into outer transitions. Apply `view-transition-scope: all` in CSS on repeated containers to prevent outer transitions capturing internal names while idle.

If an outer transition must move a component while its inner transition is active, assign `view-transition-name` to an element wrapping the inner scope. The outer transition captures and animates only the wrapper, letting the inner transition complete.

## Example

No CSS is needed on the scope element itself (`.card` or `.card ul`) to establish the scope; calling `startViewTransition()` on the element instead of `document` determines it. If the component nests inside an outer view transition, see [Running an outer transition](#running-an-outer-transition) for `view-transition-scope: all`.

```css
/* 1. Name participating child items */
.card ul li {
  view-transition-name: match-element;
}

/* 2. OPTIONAL: Customize transition timing (300ms is an example duration) */
::view-transition-group(*) {
  animation-duration: 300ms;
  animation-timing-function: ease-in-out;
}

/* 3. MANDATORY: Respect user preference for reduced motion */
@media (prefers-reduced-motion: reduce) {
  ::view-transition-group(*),
  ::view-transition-old(*),
  ::view-transition-new(*) {
    animation: none !important;
  }
}
```

```javascript
// 1. Trigger a transition scoped to a single component subtree
function runScopedTransition(scopeEl, updateDOM) {
  // MANDATORY: Call startViewTransition on the component element, not document
  const transition = scopeEl.startViewTransition(() => {
    updateDOM();
  });

  // Re-triggering startViewTransition() on the same element skips the active transition
  // and rejects `ready`. Catch the rejection to avoid unhandled promise rejection errors.
  transition.ready.catch(() => {});
}

// 2. Reorder items by moving existing DOM nodes (required for `match-element`)
// Scope to `listEl` since only the list order changes, keeping controls outside `listEl` interactive
function reorderItems(listEl, orderedIds) {
  const existing = new Map(
    Array.from(listEl.children, (li) => [li.dataset.id, li]),
  );

  runScopedTransition(listEl, () => {
    for (const id of orderedIds) {
      const li = existing.get(id);
      if (li) listEl.appendChild(li);
    }
  });
}

// 3. Remove an item while preserving exit animation and keyboard focus
// Scope to the outer `cardEl` so the card itself also transitions its height change
function removeItem(cardEl, itemEl) {
  const hadFocus = itemEl.contains(document.activeElement);
  const nextFocusTarget =
    itemEl.nextElementSibling?.querySelector('button') ??
    itemEl.previousElementSibling?.querySelector('button') ??
    cardEl.querySelector('button');

  runScopedTransition(cardEl, () => {
    itemEl.remove();
    if (hadFocus) {
      nextFocusTarget?.focus();
    }
  });
}
```

## Running an outer transition

Starting a view transition outside the intended scope (e.g., from a parent component or the document for a page transition) makes the outer transition capture and animate the scope element and everything inside it.

To prevent this, wrap the scope element in a separate wrapper element with its own `view-transition-name`, and apply `view-transition-scope: all` to the inner scope element. The outer transition captures and animates only the wrapper, not the inner scope's contents.

```html
<div class="page" id="page">
  <div class="card-wrapper">
    <section class="card" id="left">
      <h2>Card A</h2>
      <ul id="left-list">
        <li>…</li>
      </ul>
    </section>
  </div>
  <div class="card-wrapper">
    <section class="card" id="right">
      <h2>Card B</h2>
      <ul id="right-list">
        <li>…</li>
      </ul>
    </section>
  </div>
</div>
```

```javascript
document.querySelector('#page').startViewTransition(() => {
  // do your DOM updates here...
});
```

```css
/* Apply a view-transition-name on the wrapper */
.card-wrapper {
  view-transition-name: match-element;
}

/* Prevent the contents of the card being captured by an outer transition */
.card {
  view-transition-scope: all;
}

.card ul li {
  view-transition-name: match-element;
}
```

Alternatively, allow the outer transition to capture children. To retain clipping effects, use Nested View Transition Groups to clip captured children at wrapper boundaries, then manually apply `clip` to the resulting `::view-transition-group-children()` pseudo.

```css
.card-wrapper {
  overflow: clip;
  view-transition-name: match-element; /* Capture me as part of the outer VT */
  view-transition-group: contain; /* Nest children that also have a view-transition-name */
  view-transition-class: card; /* For targeting purposes */
}

/* Manually copy back the clip onto the ::view-transition-group-children pseudo */
::view-transition-group-children(.card) {
  overflow: clip;
}

.card ul li {
  view-transition-name: match-element;
}
```

## Constraints & Accessibility

- MANDATORY: Call `startViewTransition()` on the component root element, not `document`, so external `position: fixed` elements and `[popover]` overlays stay layered on top and the rest of the page stays interactive.
- MANDATORY: Preserve and move existing DOM nodes (not recreate them with `innerHTML`) when using `view-transition-name: match-element`, which tracks DOM node identity.
- MANDATORY: Respect `prefers-reduced-motion: reduce` with `@media (prefers-reduced-motion: reduce)`: set `animation: none !important` on `::view-transition-group(*)`, `::view-transition-old(*)`, and `::view-transition-new(*)`.
- MANDATORY: Preserve keyboard focus when removing a focused element during a transition: shift focus to an adjacent item or control inside the update callback.
- DO: Use Nested View Transition Groups (`view-transition-group: contain` and `overflow: clip` on `::view-transition-group-children()`) when a captured element inside the scope clips its overflow and contains nested captured elements.
- DO: Attach `transition.ready.catch(() => {})` when rapid interactions can re-trigger `element.startViewTransition()` on the same scope.
- DO: Wrap an inner scope element in a separate named wrapper when an outer transition must animate the component's position while an inner transition runs.
- DO NOT: Set `view-transition-name: none` on a scope element that clips overflow (`overflow: hidden`, `scroll`, or `clip`) or changes its own geometry; opting out of self-participation disables automatic overflow clipping.

## Fallback strategies

Element-scoped view transitions: Limited availability.
Supported: Chrome 147 (Apr 2026) and Edge 147 (Apr 2026).
Unsupported: Firefox and Safari.

View transitions: Newly available, Baseline since 2025-10-14.
Supported: Chrome 111 (Mar 2023), Edge 111 (Mar 2023), Firefox 144 (Oct 2025), and Safari 18 (Sep 2024).

If your Baseline target lacks element-scoped view transitions, run the DOM update callback immediately without animation. Falling back to `document.startViewTransition()` is not recommended for isolated component updates: it blocks concurrent transitions and obscures `position: fixed` and `[popover]` top-layer elements.

```javascript
// Feature detect specifically on Element.prototype (not document.startViewTransition)
const supportsScopedTransition = 'startViewTransition' in Element.prototype;

function runWithTransition(scopeEl, updateDOM) {
  if (!supportsScopedTransition) {
    // Fallback: apply the DOM update immediately without animation
    updateDOM();
    return;
  }

  const transition = scopeEl.startViewTransition(() => {
    updateDOM();
  });

  transition.ready.catch(() => {});
}
```

If a `document.startViewTransition()` fallback is required, preserve container clipping effects as in [Running an outer transition](#running-an-outer-transition). This breaks concurrent transitions and obscures `position: fixed` and `[popover]` top-layer elements.
