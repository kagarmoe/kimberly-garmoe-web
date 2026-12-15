# Animate Element Entry and Exit

CSS transitions could not animate elements on first DOM insertion or when `display` changed from `none`. `@starting-style` and `transition-behavior: allow-discrete` enable declarative entry/exit animations.

## Implementation

### 1. Animating `display: none` Toggles

To animate visibility toggled by an attribute (e.g. `hidden` with `display: none`):

1. **Define the visible state**: Set final property values (e.g., `opacity: 1`) on the base class.
2. **Define the entry starting state**: Use `@starting-style` for values to transition *from* when visible.
3. **Enable discrete transitions**: Include `display` in `transition` and use `transition-behavior: allow-discrete`.
4. **Define the exit state**: Set target values in the `hidden` attribute.

```css
.card {
  display: block;
  opacity: 1;
  translate: 0;
  transition:
    display,
    opacity ease-out,
    translate ease-out;
  transition-duration: 0.4s;
  /* Separate after transition so the shorthand doesn't reset it or fail in older browsers */
  transition-behavior: allow-discrete;
}

/* Entry animation: transition FROM these values when first rendered */
@starting-style {
  .card {
    opacity: 0;
    translate: 0 -20px;
  }
}

/* Exit animation: transition TO these values when hidden */
.card[hidden] {
  display: none;
  opacity: 0;
  translate: 0 -20px;
}

/* Respect user preference for reduced motion */
@media (prefers-reduced-motion: reduce) {
  .card {
    /* Disable movement and shorten duration for a simple fade */
    translate: none;
    transition-duration: 0.1s;
  }

  @starting-style {
    .card {
      translate: none;
    }
  }

  .card[hidden] {
    translate: none;
  }
}
```

### 2. Animating DOM Insertion and Removal

For elements added with `appendChild()` or removed with `remove()`:

- **Entry**: Use `@starting-style` as above. The browser detects the change from "nothing" to initial styles and transitions from those values.
- **Removal**: `element.remove()` is instant and triggers no CSS transition. Trigger the exit transition first, wait for it to finish, then remove the node.

```javascript
// 1. Trigger exit transition
element.hidden = true;

// 2. Wait for all active transitions/animations to finish,
//    with a failsafe timeout in case an animation never ends (e.g. for looping animations)
const animations = element.getAnimations();
if (animations.length > 0) {
  await Promise.race([
    // Promise.allSettled ensures we wait even if some animations fail
    Promise.allSettled(animations.map(a => a.finished)),
    new Promise(r => setTimeout(r, 2000))
  ]);
}

// 3. Finally remove the node from the DOM
element.remove();
```

## Constraints & Accessibility

- **MANDATORY**: Use `transition-behavior: allow-discrete` for `display` transitions; otherwise the element disappears instantly on exit.
- **DO NOT** use `allow-discrete` in the `transition` shorthand: older browsers ignore the whole `transition` declaration. Use a separate `transition-behavior: allow-discrete` declaration unless intentional.
- **MANDATORY**: Use `@starting-style` for entry animations. Without it, browsers skip transitions on an element's first style update (initial render or `display: none` change).
- **DO**: Include `overlay` in the `transition` list for top-layer elements like `<dialog>` or `popover` so they stay in the top layer during exit.
- **DO**: Respect reduced-motion preferences with the `prefers-reduced-motion` media query.
- **DO NOT**: Rely on `@starting-style` for exit animations; it defines only the *starting* point for an entry transition. The transition to the hidden state defines exits.

## Fallback strategies

Baseline status for @starting-style: Newly available. It's been Baseline since 2024-08-06.
Supported by: Chrome 117 (Sep 2023), Edge 117 (Sep 2023), Firefox 129 (Aug 2024), and Safari 17.5 (May 2024).

### Fallbacks & browser support for transition-behavior

Baseline status for transition-behavior: Newly available. It's been Baseline since 2024-08-06.
Supported by: Chrome 117 (Sep 2023), Edge 117 (Sep 2023), Firefox 129 (Aug 2024), and Safari 17.4 (Mar 2024).

Browser support for the css.properties.transition-behavior.transitionable_display capability: Limited availability.
Supported by: Chrome 117 (Sep 2023), Edge 117 (Sep 2023), and Safari 18 (Sep 2024).
Unsupported in: Firefox.

Firefox 129+ parses `transition-behavior: allow-discrete` (`CSS.supports('transition-behavior', 'allow-discrete')` returns `true`) but does not transition `display` (Firefox bug 1882408); elements disappear immediately on exit.

To detect discrete `display` transition support reliably, probe whether a temporary element's computed `display` stays visible when transitioned to `none`, not just `CSS.supports(...)`:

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

### Exit fallback when discrete `display` transitions are unsupported

Entry animations with `@starting-style` work across modern browsers without JavaScript. Without discrete `display` transitions (`!canTransitionDisplay()`), `hidden` applies `display: none` immediately and skips the exit (when hiding and before `element.remove()`). Separate visual exit state (`[data-closing]`) from `display: none` (`[hidden]`) so `opacity` and `translate` finish before hiding/removal. Replace `.card[hidden]` rules from step 1 (including `prefers-reduced-motion`) with:

```css
.card:where([hidden], [data-closing]) {
  opacity: 0;
  translate: 0 -20px;
}

.card[hidden] {
  display: none;
}

@media (prefers-reduced-motion: reduce) {
  .card:where([hidden], [data-closing]) {
    translate: none;
  }
}
```

```javascript
async function hideElement(el) {
  if (canTransitionDisplay()) {
    el.hidden = true;
  } else {
    el.setAttribute('data-closing', '');
  }

  const animations = el.getAnimations();
  if (animations.length > 0) {
    await Promise.race([
      Promise.allSettled(animations.map((a) => a.finished)),
      new Promise((r) => setTimeout(r, 2000)),
    ]);
  }

  // Skipped if showElement() cancelled the close mid-animation.
  if (el.hasAttribute('data-closing')) {
    el.removeAttribute('data-closing');
    el.hidden = true;
  }
}

function showElement(el) {
  el.removeAttribute('data-closing');
  el.hidden = false;
}

async function removeElement(el) {
  await hideElement(el);
  el.remove();
}
```
