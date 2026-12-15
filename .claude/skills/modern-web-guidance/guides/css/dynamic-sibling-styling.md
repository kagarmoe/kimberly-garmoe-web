# Styling siblings based on count and index

Historically, unique sibling styles needed complex `:nth-child` loops or JavaScript inline styles. Modern CSS `sibling-index()` and `sibling-count()` calculate these in stylesheets, enabling dynamic layouts and color systems adapting to added/removed elements.

## Dynamic color systems

Create a color spectrum across sibling groups by calculating a unique hue or lightness per child, giving a consistent gradient regardless of item count.

```css
.swatch {
  /* Calculate hue by dividing the full 360deg circle by total siblings */
  /* and multiplying by the current element's 1-based index */
  background-color: hsl(
    calc(360deg / sibling-count() * sibling-index()),
    70%,
    50%
  );
}
```

## Symmetrical layout and fan effects

For symmetrical effects (e.g., a "fan" or centered items), use total count to find the list midpoint.

```css
.card {
  /* Find the center index (e.g., 3 if there are 5 siblings) */
  --center: calc((sibling-count() + 1) / 2);

  /* Rotate items away from the center: negative for left, positive for right */
  /* center element gets 0deg rotation */
  transform: rotate(calc(10deg * (sibling-index() - var(--center))));
}
```

## Circular and complex positioning

Combine these functions with CSS trigonometry (`sin()`, `cos()`) to place elements in a perfect circle without manual coordinates.

```css
.orb {
  /* Calculate the angle for this item's position on a 360deg circle */
  --angle: calc(360deg / sibling-count() * sibling-index());
  --radius: 150px;

  /* Set the pre-transformed position for all items to be centered */
  position: absolute;
  place-self: center;


  /* Position each element around the parent center */
  transform: translate(
    calc(cos(var(--angle)) * var(--radius)),
    calc(sin(var(--angle)) * var(--radius))
  );
}
```

### Fallback strategies

sibling-count() and sibling-index(): Newly available, Baseline since 2026-08-18.
Supported: Chrome 138 (Jun 2025), Edge 138 (Jun 2025), Firefox 154 (Aug 2026), and Safari 26.2 (Dec 2025).

If `sibling-index()` and `sibling-count()` are unsupported, inject CSS custom properties via JavaScript. **MANDATORY:** Use `CSS.supports()` feature detection so the script runs only when needed.

```js
/* MANDATORY: Check for native support before applying fallback */
if (!CSS.supports('top: calc(sibling-index() * 1px)')) {
  const items = document.querySelectorAll('.item');
  items.forEach((item, index) => {
    /* MANDATORY: Injected index must be 1-based to match native function */
    item.style.setProperty('--sibling-index', index + 1);
    item.style.setProperty('--sibling-count', items.length);
  });
}
```

In CSS, use these variables as a base and override with native functions inside `@supports`. **MANDATORY:** Wrap native overrides in `@supports` so variables stay valid in older browsers.

```css
.item {
  /* 1. Set base values using variables (from JS fallback) */
  --index: var(--sibling-index);
  --count: var(--sibling-count);

  /* 2. Use the computed variables - replace this with your implementation-specific styles */
  background-color: hsl(calc(360deg / var(--count) * var(--index)), 70%, 50%);
}

@supports (top: calc(sibling-index() * 1px)) {
  .item {
    /* 3. Override with native functions ONLY if supported */
    --index: sibling-index();
    --count: sibling-count();
  }
}
```
