# Scroll Position Aware Elements

## Overview

Improve floating button UX (e.g. a "Back to Top" link) by showing it only when useful. Build it with CSS `container-scroll-state-queries`, styling from container scroll position without JavaScript scroll listeners/observers.

## Implementation

### 1. Establish the Scroll Container

Declare the scroll container as a scroll-state query container.

```css
.scroller {
  overflow-y: auto;
  /* Establish this element as a scroll-state query container */
  container-type: scroll-state;
}
```

### 2. Style the Floating Element

Place the element inside the container and style it. Hide it by default.

```css
.back-to-top {
  position: sticky;
  bottom: 20px;
  visibility: hidden;
  opacity: 0;
  translate: 0 20px;
  transition:
    visibility 0.3s,
    opacity 0.3s ease,
    translate 0.3s ease;
}
```

> [!IMPORTANT]
> Sticky or floating elements hover above scrollable content. Give main content enough bottom padding or margin so the last few elements are not permanently covered by the button at full bottom scroll.

### 3. Respond to the Scroll State

Use `@container` with `scroll-state`. To check whether the user scrolled down, check whether the container is scrollable to the top.

```css
/* When the container can be scrolled toward the top, it means the user has scrolled down */
@container scroll-state(scrollable: top) {
  .back-to-top {
    visibility: visible;
    opacity: 1;
    translate: 0 0;
  }
}
```

### 4. Manage Focus and Scroll Container Semantics

When hiding elements by scroll position, account for focus loss. E.g., if focus is on "Back to Top" and the user presses `Page Up` or `Home` to scroll without activating it, the control hides (`visibility: hidden`) at the top, resetting focus to `<body>`. On `focusout`, when the hidden control loses focus without moving it elsewhere, move focus to the scrollable region:


## Fallback strategies

Browser support for Container scroll-state queries: Limited availability.
Supported by: Chrome 144 (Jan 2026) and Edge 144 (Jan 2026).
Unsupported in: Firefox and Safari.

### Basic Fallback
If `container-scroll-state-queries` is unsupported, the floating element stays invisible via default `visibility: hidden`. To keep functionality, make it always visible in unsupported browsers.

```css
/* Fallback for browsers that do not support the feature */
.back-to-top {
  visibility: visible; /* Always visible */
  opacity: 1;
}

/* Override for supported browsers to handle dynamic visibility */
@supports (container-type: scroll-state) {
  .back-to-top {
    visibility: hidden;
    opacity: 0;
  }
  
  @container scroll-state(scrollable: top) {
    .back-to-top {
      visibility: visible;
      opacity: 1;
      translate: 0 0;
    }
  }
}
```

### Advanced Fallback (Intersection Observer)
If dynamic visibility is required, use an `IntersectionObserver` to toggle a class when a sentinel at the scroller top leaves view.

```html
<!-- Sentinel element placed at the top of the scroller -->
<div class="scroll-sentinel"></div>
```

```css
/* Marker styling to ensure it does not affect layout */
.scroll-sentinel {
  height: 0;
  width: 0;
  visibility: hidden;
}

.scrolled .back-to-top {
  visibility: visible;
  opacity: 1;
  translate: 0 0;
}
```

```javascript
if (!CSS.supports('container-type', 'scroll-state')) {
  const sentinel = document.querySelector('.scroll-sentinel');
  const scroller = document.querySelector('.scroller');

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      // If the sentinel is NOT intersecting, it means the user has scrolled down
      if (!entry.isIntersecting) {
        scroller.classList.add('scrolled');
      } else {
        scroller.classList.remove('scrolled');
      }
    });
  }, { root: scroller });

  observer.observe(sentinel);
}
```
