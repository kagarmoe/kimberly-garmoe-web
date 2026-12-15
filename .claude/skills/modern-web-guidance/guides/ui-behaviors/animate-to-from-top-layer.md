# Animate Elements To and From Top Layer

Top-layer elements (`<dialog>`, `popover`, tooltips) toggle between `display: none` and visible, making animation hard. Modern CSS provides `@starting-style`, `transition-behavior: allow-discrete`, and `overlay` for entry/exit transitions. Examples use CSS nesting.

## Implementation

### 1. Enable Discrete Transitions

To animate `display`, set `transition-behavior: allow-discrete` so the element stays visible during exit. With the `transition` shorthand, place it afterward so it isn't reset.

### 2. The `overlay` Property

When an element enters or leaves the top layer, transition `overlay` so it stays there during animation and avoids premature clipping by other elements or the viewport.

### 3. Entry Animations with `@starting-style`

Use `@starting-style` for styles an element transitions *from* on first render or `display` change from `none`.

### 4. Animating the Backdrop

Animate `::backdrop` via transitions on its own properties.

## Example

```css
/* 1. Define the visible (open) state */
dialog[open],
[popover]:popover-open {
  opacity: 1;

  /* 2. Define the starting state for entry (must come after open state) */
  @starting-style {
    opacity: 0;
  }

  /* Scale only for users who haven't asked for reduced motion (see 5) */
  @media (prefers-reduced-motion: no-preference) {
    transform: scale(1);

    @starting-style {
      transform: scale(0.9);
    }
  }
}

/* 3. Define the base (closed/exit) state and transitions */
dialog,
[popover] {
  opacity: 0;

  /* MANDATORY: transition display and overlay for top-layer elements */
  transition-property: opacity, transform, display, overlay;
  transition-duration: 0.3s;
  transition-timing-function: ease-out;
  /* Separate after transition so a shorthand doesn't reset it or fail in older browsers */
  transition-behavior: allow-discrete;

  @media (prefers-reduced-motion: no-preference) {
    transform: scale(0.9);
  }
}

/* 4. Animate the backdrop */
dialog::backdrop,
[popover]::backdrop {
  background-color: rgba(0, 0, 0, 0);
  transition-property: background-color, display, overlay;
  transition-duration: 0.3s;
  transition-timing-function: ease-out;
  /* Separate after transition so a shorthand doesn't reset it or fail in older browsers */
  transition-behavior: allow-discrete;
}

dialog[open]::backdrop,
[popover]:popover-open::backdrop {
  background-color: rgba(0, 0, 0, 0.5);

  @starting-style {
    background-color: rgba(0, 0, 0, 0);
  }
}

/* 5. Respect user preference for reduced motion: the scale above only applies
   with no-preference, so this only shortens the fade */
@media (prefers-reduced-motion: reduce) {
  dialog,
  [popover] {
    transition-duration: 0.1s;
  }
}
```

## Constraints & Accessibility

- MANDATORY: Include `overlay` in the `transition` list for any element moving into or out of the top layer.
- MANDATORY: Use `transition-behavior: allow-discrete` when transitioning `display` and `overlay`.
- DO NOT: Use `allow-discrete` in the `transition` shorthand; older browsers ignore the whole `transition` declaration. Unless intentional, declare `transition-behavior: allow-discrete` separately.
- MANDATORY: Respect reduced motion: apply transforms only inside `@media (prefers-reduced-motion: no-preference)` and shorten duration inside `@media (prefers-reduced-motion: reduce)` for a short fade.
- DO: Place `@starting-style` inside or after the "open" selector for correct cascading.
- DO NOT: Use `@starting-style` for exits; exits come from the transition to the closed base state.

## Fallback strategies

@starting-style: Newly available since 2024-08-06.
Supported by: Chrome 117 (Sep 2023), Edge 117 (Sep 2023), Firefox 129 (Aug 2024), and Safari 17.5 (May 2024).

overlay: Limited availability.
Supported by: Chrome 117 (Sep 2023) and Edge 117 (Sep 2023).
Unsupported in: Firefox and Safari.

### Fallbacks & browser support for transition-behavior

transition-behavior: Newly available since 2024-08-06.
Supported by: Chrome 117 (Sep 2023), Edge 117 (Sep 2023), Firefox 129 (Aug 2024), and Safari 17.4 (Mar 2024).

css.properties.transition-behavior.transitionable_display capability: Limited availability.
Supported by: Chrome 117 (Sep 2023), Edge 117 (Sep 2023), and Safari 18 (Sep 2024).
Unsupported in: Firefox.

Firefox 129+ parses `transition-behavior: allow-discrete` (`CSS.supports('transition-behavior', 'allow-discrete')` returns `true`) but doesn't transition `display` (Firefox bug 1882408); elements disappear immediately on exit.

Detect discrete `display` transition support by probing whether a temporary element's computed `display` stays visible when transitioned to `none`, not only with `CSS.supports('transition-behavior', 'allow-discrete')`:

```javascript
let supportsDisplayTransition;
function canTransitionDisplay() {
  if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
  if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
    return false;
  }
  const probe = document.createElement('div');
  // The shorthand is intentional here: browsers that don't parse allow-discrete
  // drop the whole declaration, so display: none applies instantly and the probe
  // correctly returns false. !important guards against global reduced-motion
  // resets like `* { transition: none !important }`.
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = 'none';
  supportsDisplayTransition = getComputedStyle(probe).display === 'block';
  probe.remove();
  return supportsDisplayTransition;
}
```

### Top-layer exit fallback

Entry animations use pure CSS in browsers supporting `@starting-style`; no `.is-opening` class is needed because entries don't depend on `overlay` or discrete `display` transitions.

Exit animations require `overlay` and discrete `display` support. If either is unsupported (e.g. Firefox and Safari), wrap open-state selectors in `:is()` and append `:where(:not([data-closing]))` (nesting `&::backdrop` and `@starting-style`). Setting `data-closing` triggers the exit while the element stays in the top layer. Wait for `getAnimations()` to settle before `.close()` or `.hidePopover()`:

```css
:is(dialog[open], [popover]:popover-open):where(:not([data-closing])) {
  opacity: 1;

  @starting-style {
    opacity: 0;
  }

  @media (prefers-reduced-motion: no-preference) {
    transform: scale(1);

    @starting-style {
      transform: scale(0.9);
    }
  }

  &::backdrop {
    background-color: rgb(0 0 0 / 0.5);

    @starting-style {
      background-color: transparent;
    }
  }
}
```

```javascript
// Evaluate lazily: canTransitionDisplay() needs document.body, so a top-level
// const would be permanently false if this script runs in <head>.
function supportsTopLayerExit() {
  return window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay();
}

async function closeTopLayer(element) {
  if (!supportsTopLayerExit()) {
    element.setAttribute('data-closing', '');
    const animations = element.getAnimations({ subtree: true });
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise((r) => setTimeout(r, 2000)),
      ]);
    }
    if (!element.hasAttribute('data-closing')) return;
    element.removeAttribute('data-closing');
  }

  element.close();
  // Or for popover:
  // element.hidePopover();
}

// Route native close requests (Esc, closedby light dismiss) through the same
// helper so they animate too, instead of closing instantly.
dialog.addEventListener('cancel', (event) => {
  event.preventDefault();
  closeTopLayer(dialog);
});
```

Popover light dismiss and `popovertarget` toggles can't be intercepted (`beforetoggle` is cancelable only when opening), so exits are instant in browsers needing the fallback. If exits matter, provide an explicit close control calling `closeTopLayer()`.

### Fallbacks & browser support for Popover

Popover: Newly available since 2025-01-27.
Supported by: Chrome 116 (Aug 2023), Edge 116 (Aug 2023), Firefox 125 (Apr 2024), Safari 17 (Sep 2023), and Safari iOS 18.3 (Jan 2025).

The Popover API is mostly progressive enhancement, but top-layer promotion, light-dismiss, and `popovertarget` invocation lack CSS-only equivalents. Older browsers need a polyfill or manual fallback.

Polyfill: For `popover` in older browsers, conditionally load [`@oddbird/popover-polyfill`](https://github.com/oddbird/popover-polyfill). MANDATORY: Detect support via the `popover` property on `HTMLElement.prototype`; load the polyfill only without native support, never unconditionally.

With a bundler or import map:

```js
// MANDATORY: Feature detect 'popover' on HTMLElement.prototype.
if (!Object.hasOwn(HTMLElement.prototype, "popover")) {
  import("@oddbird/popover-polyfill");
}
```

Without a package manager, import from a CDN, e.g. `"https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js"`.

Caveats when using the polyfill:
- Do NOT use the `popover` IDL attribute before the polyfill fully loads: it won't mirror as an attribute, the polyfill won't pick up the popover, and the property permanently shadows the polyfill accessor. Use `setAttribute()`/`removeAttribute()`.
- Styling caveat: The polyfill can't define the real `:popover-open` pseudo-class; it applies a `.\:popover-open` class. MANDATORY: Combine both with `:is()` or `:where()`, or browsers without `:popover-open` discard the rule:

```css
[popover]:is(:popover-open, .\:popover-open) {
  display: block;
}
```

The polyfill patches `querySelector`, `querySelectorAll`, `matches`, and `closest` on documents and elements to match `.\:popover-open` for `:popover-open` queries, so don't list both.

```js
// Good:
const isOpen = element.matches(':popover-open');
// Bad:
const isOpen = element.matches(':popover-open, .\:popover-open');
```

Hide popovers before the polyfill loads with CSS:

```css
@supports not selector(:popover-open) {
  [popover]:not(.\:popover-open) {
    display: none;
  }
}
```
