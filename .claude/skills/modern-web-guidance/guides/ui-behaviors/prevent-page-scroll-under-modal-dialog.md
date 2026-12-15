# Prevent the Page Underneath a Modal Dialog from Scrolling

Opening a `<dialog>` as a modal with `showModal()` promotes it to the top layer and marks the rest of the document inert. This blocks clicks and keyboard focus on the underlying page but not scrolling:

1. Scrolling with the pointer or touch gesture over `::backdrop` scrolls the page underneath.
2. Scrolling inside the `<dialog>` chains to the underlying page at the dialog's scroll boundary, or immediately if dialog content does not overflow.

Per CSS Overscroll Behavior, `overscroll-behavior` applies to **all scroll container elements**, including non-scrollable ones (`overflow: hidden`, or `overflow: auto` without overflowing content). Combine `overscroll-behavior: contain` on the `<dialog>` with `overflow: hidden` and `overscroll-behavior: contain` on `dialog::backdrop` for pure CSS prevention.

## Implementation

### 1. Contain scroll chaining on the `<dialog>`

The UA stylesheet sets `overflow: auto` on `<dialog>`, making it a scroll container by default. Apply `overscroll-behavior: contain` (or `none`) to `dialog:modal` (or `dialog`).

### 2. Turn `::backdrop` into a scroll container and contain its scroll

By default `dialog::backdrop` has `overflow: visible`, so it is **not** a scroll container and ignores `overscroll-behavior`. Set `overflow: hidden` on `dialog::backdrop` to make it a non-scrollable scroll container, paired with `overscroll-behavior: contain`, so gestures over the backdrop are trapped.

## Example Code

```css
dialog:modal {
  /* MANDATORY: Prevent scroll gestures inside the modal (even when its content
     does not overflow) from chaining to the underlying page. */
  overscroll-behavior: contain;
}

dialog::backdrop {
  /* MANDATORY: ::backdrop defaults to overflow: visible (not a scroll container).
     Set overflow: hidden so it becomes a non-scrollable scroll container that
     honors overscroll-behavior. */
  overflow: hidden;
  overscroll-behavior: contain;
}
```

## Best Practices & Constraints

- **MANDATORY**: Set `overscroll-behavior: contain` on the `<dialog>` itself (`dialog:modal`) and on `dialog::backdrop`, or gestures over the backdrop or inside the dialog still chain to the page.
- **MANDATORY**: Set `overflow: hidden` (or `overflow: auto`) on `dialog::backdrop` so it becomes a scroll container; otherwise `::backdrop` defaults to `overflow: visible` and `overscroll-behavior` has no effect.
- **DO NOT** use `overflow: clip` or `overflow: visible` on `dialog::backdrop` or `dialog`: neither establishes a scroll container, so `overscroll-behavior` does not apply.
- **DO NOT** apply `overflow: hidden` or `position: fixed` to `<html>` or `<body>` to lock scrolling while a dialog is open: mutating root overflow removes the page scrollbar (causing horizontal layout shift), can reset or jump scroll position, and can break `position: sticky` on the underlying page.

## Fallback Strategies

Browser support for overscroll-behavior: Limited availability.
Supported by: Chrome 144 (Jan 2026), Edge 144 (Jan 2026), and Firefox 150 (Apr 2026).
Unsupported in: Safari.

Major browsers support `overscroll-behavior` for overflowing scroll containers, but honoring it on **non-scrollable** scroll containers is newer and cannot be feature detected.

**DO NOT** feature-detect non-scrollable container support with `@supports (overscroll-behavior: contain)` or `CSS.supports('overscroll-behavior', 'contain')`. All modern browsers support the property syntax and return `true`, even if they enforce it only when content overflows.

Treat scroll containment on non-scrollable scroll containers as a **progressive enhancement**:

- Supporting browsers completely prevent background page scrolling over `dialog::backdrop` and inside the `<dialog>`, whether or not content overflows.
- Without support, `overscroll-behavior: contain` on `dialog` still prevents scroll chaining when dialog content overflows and is scrollable. `showModal()` still traps focus and marks the background document `inert`.
- Prefer this over legacy workarounds applying `overflow: hidden` or `position: fixed` to `<html>` or `<body>`: it preserves the root scrollbar, avoids horizontal layout shifts, does not jump scroll position, and does not break `position: sticky` elements.
