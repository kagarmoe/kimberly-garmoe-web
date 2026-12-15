# CSS: Modern Architecture

Reference for maintainable, standard-compliant CSS.

- [1. Foundations](#1-foundations)
- [2. Inheritance and The Cascade](#2-inheritance-and-the-cascade)
- [3. Selectors and scoping](#3-selectors-and-scoping)
  - [Prefer CSS selectors over JS for complex element targeting](#prefer-css-selectors-over-js-for-complex-element-targeting)
  - [Use `:is()` (or `:where()`) instead of CSS rule duplication for fallbacks](#use-is-or-where-instead-of-css-rule-duplication-for-fallbacks)
  - [Avoid overmatching](#avoid-overmatching)
    - [Use `:not()` instead of overrides to exclude irrelevant states/targets](#use-not-instead-of-overrides-to-exclude-irrelevant-statestargets)
    - [Prefer `@scope` over `:not()` for excluding (potentially deeply nested) subtrees](#prefer-scope-over-not-for-excluding-potentially-deeply-nested-subtrees)
    - [Overrides are fine for specialization](#overrides-are-fine-for-specialization)
    - [No global resets](#no-global-resets)
  - [Nesting and scoping](#nesting-and-scoping)
- [4. Interactivity](#4-interactivity)
- [5. Design Tokens and Theming](#5-design-tokens-and-theming)
  - [Theming](#theming)
- [6. Responsive design](#6-responsive-design)
- [7. Typography](#7-typography)
- [8. Visual effects](#8-visual-effects)
- [9. Shapes](#9-shapes)
- [10. Transitions \& animations](#10-transitions--animations)
- [11. Generated content](#11-generated-content)


## 1. Foundations

Avoid knowledge duplication. Prefer variables over repetition, but prefer built-in conventions:
- `currentColor` over a variable set to `color`
- `inherit` over a parent variable used on the same property across parent and child
- `em` units over `font-size: var(--size)`
- `cqw`/`cqh` (or logical `cqi`/`cqb`) over repeating box model values
- Code duplication isn't knowledge duplication. Aim for robustness and maintainability, not fewer characters.
- Prefer logical properties and values (e.g., `margin-inline-start` over `margin-left`) so styles adapt to writing modes and orientations. External translation tools often show translated text in context even without localization plans.
- Don't use logical properties indiscriminately. Ask "would I want this to flip in RTL?" If no, use the physical property.
- Consider viewing modes (dark, high contrast), viewport sizes, and input modes (touch, keyboard, pointer).

## 2. Inheritance and The Cascade

Avoid BEM naming for specificity. Use modern CSS like cascade layers and `:where()` to make cascade behavior predictable and match author intent.

Use cascade layers (`@layer`) for explicit priority zones (e.g., `reset`, `base`, `theme`, `components`, `utilities`), and declare order upfront (e.g., `@layer reset, base, theme, components, utilities;`).
Within layers, use `:where()` so selectors compete only on meaningful signals, not incidental filters (`:not()` edge cases, remote ancestors) or one-off easily overridable defaults.

Use `inherit`, `initial`, `unset`, or `revert` instead of explicit values for maintainability and intent. Examples:
- For a child transition matching the parent's `transition-*` properties, use `transition: inherit` instead of repeating them.
- Use `initial` to reset a property instead of specifying its value explicitly.

## 3. Selectors and scoping

Modern browser-native selectors reduce the need for preprocessors and complex JS state tracking.

### Prefer CSS selectors over JS for complex element targeting

- DO use `:has()` to style parents from child state instead of JS classes (e.g., `label:has(:checked)` instead of `label.has-checked`). For more information, see `child-state-based-styling` (via `npx -y modern-web-guidance@latest retrieve "child-state-based-styling"`) and `content-based-styling` (via `npx -y modern-web-guidance@latest retrieve "content-based-styling"`).
- DO NOT nest `:has()` or use pseudo-elements inside it (browser API limitation)
- Use `:nth-child(<An+B> of <selector>)` for every n-th element of a type. E.g., `details:nth-child(1 of [open])` styles the first open `<details>` it finds; `details[open]:first-child` styles only the first child if it's open.

### Use `:is()` (or `:where()`) instead of CSS rule duplication for fallbacks

DO NOT duplicate CSS rules for pseudo-class fallbacks. Use `:is()` or `:where()` and their forgiving parsing rules.

```css
/* BAD: duplicate rules instead of using `:where()` */
[popover]:popover-open {
  /* styles for native popovers */
}
[popover].\:popover-open {
  /* same styles again, for polyfilled popovers */
}

/* GOOD */
[popover]:where(:popover-open, .\:popover-open) {
  /* same styles in one rule */
}
```

Do NOT use this for pseudo-elements, which `:is()` and `:where()` don't support.

### Avoid overmatching

Write selectors that express _intent_.

#### Use `:not()` instead of overrides to exclude irrelevant states/targets

To exclude fundamentally irrelevant states or elements, use `:not()`.

E.g., to add bottom borders between list items, don't do this:

```css
.fancy-list li {
  border-bottom: 1px solid silver;
}

.fancy-list li:last-child {
  border-bottom: none;
}
```

This can overwrite a desirable `border-bottom` from another rule. The intent was a border only on non-last `li` elements; the code poorly expresses that. This is clearer:

```css
.fancy-list li:not(:last-child) {
  border-bottom: 1px solid silver;
}
```

Similarly, don't do this:

```css
button:hover {
  background: var(--color-blue);
}

button:disabled {
  background: var(--color-neutral);
}
```

Reordering these rules gives disabled buttons a hover background. Instead, do this:

```css
button:hover:not(:disabled) {
  background: var(--color-blue);
}

button:disabled {
  background: var(--color-neutral);
}
```

This works in any order because the first rule doesn't overmatch.

If you _must_ override (e.g., an experimental container query where the `not` case is also the fallback), `revert-layer` can sometimes remove the value without coupling it to specific values. It works only if the fallback value is also layered.

#### Prefer `@scope` over `:not()` for excluding (potentially deeply nested) subtrees

`:not()` with descendant selectors can exclude subtrees, but works poorly for deep nesting. E.g., `.card :not(.content *)` fails for nested cards. `@scope` accounts for hierarchical proximity:

```css
@scope (.card) to (.content) {
  /* styles for elements inside .card but not inside .content */
}
```

This works even for nested cards.

#### Overrides are fine for specialization

This is fine:

```css
button {
  background: var(--color-neutral);
}

button.primary {
  background: var(--color-blue);
}
```

Both rules express legitimate _intent_: buttons are generally neutral, but primary ones are blue.

#### No global resets

DO NOT use global resets (styles on `*`); web components or lower-priority cascade layers can't override them without `!important`. Apply resets to specific element types and/or conditions instead.

### Nesting and scoping

Use native CSS nesting to group related styles when it improves maintainability and readability.

Prefer `@scope` over nesting when proximity matters more than pure specificity. This is common when selectors can nest in any order, but the closest match (element -> ancestor order) should win, like theming classes.

E.g., this doesn't work as expected:

```css
.dark .invert { color-scheme: light }
.light .invert { color-scheme: dark }
```

If `.invert` is nested within _both_ `.dark` and `.light`, it always resolves to dark mode because both rules have equal specificity. `@scope` fixes this:

```css
@scope (.dark) {
  .invert { color-scheme: light }
}

@scope (.light) {
  .invert { color-scheme: dark }
}
```

## 4. Interactivity

See `accessibility` (via `npx -y modern-web-guidance@latest retrieve "accessibility"`) for focus rings, touch targets, and custom gestures.

## 5. Design Tokens and Theming

Use CSS custom properties on `:root` for core design variables (colors, fonts, sizes) used throughout the design, for visual consistency and scaling UI design across teams.
DO NOT specify nontrivial styling values inline. E.g., `background: transparent` or `padding: 0` is ok, but `background: #f06` or `padding: .3em` is not.
Exception: when small, simple code matters far more than long-term maintainability and evolution, like testcases.

Usually organize tokens in tiers, each building on the previous:
1. Tier 1: Literal design tokens (e.g., `--color-blue-10`, `--color-gray-90`, `--font-sans-serif`, `--size-xl`)
2. Tier 2: Semantic design tokens (e.g., `--color-accent`, `--color-neutral`, `--font-body`, `--font-heading`)
3. Tier 3: General UI design tokens (e.g., `--ui-border`, `--surface-bg-subtle`)
4. Tier 4: Component-specific design tokens (e.g., `--button-bg-primary-hover`, `--button-border-color-secondary`)

Smaller scopes need fewer tiers. A quick demo or toy app is fine with one tier. Don't overengineer.
Check existing naming and level conventions before inventing your own.

### Theming

- Dark mode: see `dark-mode` (via `npx -y modern-web-guidance@latest retrieve "dark-mode"`) and `component-specific-light-dark-theme` (via `npx -y modern-web-guidance@latest retrieve "component-specific-light-dark-theme"`).
- Forced Colors Mode: see `color` (via `npx -y modern-web-guidance@latest retrieve "color"`).
- Generating tints and shades: see `color` (via `npx -y modern-web-guidance@latest retrieve "color"`).
- Theming browser-generated UI (selection, scrollbars, form controls): see `browser-ui-theming` (via `npx -y modern-web-guidance@latest retrieve "browser-ui-theming"`).

## 6. Responsive design

See `responsive-design` (via `npx -y modern-web-guidance@latest retrieve "responsive-design"`) for components adapting to their space, layouts surviving mobile browser UI showing and hiding, reserving media space before load, and text scaling with the viewport.

## 7. Typography

See `typography` (via `npx -y modern-web-guidance@latest retrieve "typography"`) for readability, accessibility, and text aesthetics on Web UIs.

## 8. Visual effects

See `visual-effects` (via `npx -y modern-web-guidance@latest retrieve "visual-effects"`) for look & feel enhancements like depth, texture, elevation, blended layers, pleasing gradients, and flexible pattern backgrounds.

## 9. Shapes

Use `corner-shape: squircle` for more pleasing curves as a progressive enhancement over rounded corners.

See `element-shape` (via `npx -y modern-web-guidance@latest retrieve "element-shape"`) for non-rectangular shapes like triangles, polygons, arrows, speech bubbles, and more.

## 10. Transitions & animations

See `motion` (via `npx -y modern-web-guidance@latest retrieve "motion"`). For rendering performance (`content-visibility`, containment), see `performance` (via `npx -y modern-web-guidance@latest retrieve "performance"`).

## 11. Generated content
See `accessible-generated-content` (via `npx -y modern-web-guidance@latest retrieve "accessible-generated-content"`) for decorative or supplementary CSS content without breaking screen readers or copy-paste.
