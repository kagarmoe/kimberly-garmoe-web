# Semantic Component Adaptation

Use style queries (`@container style()`) to trigger contextual variations without hardcoding their producers or consumers, reducing design system coupling and improving extensibility and encapsulation.

E.g., `section.featured { --surface: featured }` marks a context; `main { --surface: featured }` can make a landing page default to it. Components then react: a card reveals a promotional badge, a button defaults to its filled variant, etc.

Style queries keep **both sides decoupled**: featured surfaces never name adapting elements; components never inspect the context producer. Either side extends independently—new components or featured surfaces—without changing the other. Descendant selectors (e.g., `.featured .button`) encode both sides and must change when either changes.

## When to use this guide

This guide covers *behavioral* changes: a component deciding **what to render, how to arrange itself, or which variant to present** in context—hiding a badge, switching layout direction, or swapping button variant.

For *token-level* changes—density modes, themes, or higher-order tokens uniformly shifting padding, color, and similar values across components—see `design-token-reactivity` (via `npx -y modern-web-guidance@latest retrieve "design-token-reactivity"`).

## Choosing the right tool

Use a style query when **both sides may change independently**—new elements may produce the context or new components may react to it. Indirection buys extensibility and encapsulation; style queries cross shadow DOM boundaries. Otherwise use the simpler tool:

- **Descendant selectors** (`.toolbar .button`): fixed, one-off relationship, not reusable or extensible. YAGNI applies—do not add indirection you will not use.
- Size queries (`@container (min-width: …)`): layout and density changes driven by available space, not semantic state.
- Style queries (`@container style(…)`): semantic state—what a component should render, arrange, or present in a given context.

## Implementation Directives

1. Define a semantic context flag with a CSS custom property on a container.
2. **DO NOT** set `container-type` for style queries; they query inherited custom properties on the nearest ancestor and need no explicit containment context.
3. **MANDATORY**: Use `@container style(--property: value)` to style descendant elements. Style queries cannot match the element the property is set on—only its descendants.
4. **DO** prefer style queries over descendant selectors when the relationship must stay extensible or cross component/shadow DOM boundaries (see *Choosing the right tool* above). Keep descendant selectors for fixed, one-off relationships.

## Implementation Example

```css
/* 1. Set the context on a layout container */
.featured {
  --surface: featured; /* Semantic context flag for children */
}

/* 2. Component reacts to inherited flag */
.button {
  /* Default: Outlined informational style */
  background: transparent;
  border: 1px solid currentColor;
}

.badge {
  /* Default: Hidden — only revealed in featured surfaces */
  display: none;
}

@container style(--surface: featured) {
  .button {
    /* Automatic switch to Filled promotional style */
    background: var(--brand-accent);
    color: white;
    border: none;
  }

  .badge {
    /* Reveal decorative elements only in featured context */
    display: block;
  }
}
```

## Fallback Strategies

Container style queries: Newly available, Baseline since 2026-05-19.
Supported: Chrome 111 (Mar 2023), Edge 111 (Mar 2023), Firefox 151 (May 2026), and Safari 18 (Sep 2024).

Until container style queries are widely available, layer them on as progressive enhancement: ship a selector-based default and let the style query override when supported. Use `:where()` on the context selector so the style query wins by source order.

```css
/* Default styles — work everywhere */
.button {
  background: transparent;
  border: 1px solid currentColor;
}

.badge {
  display: none;
}

/* Selector-based contextual styles — broad browser support */
:where(.featured) .button {
  background: var(--brand-accent);
  color: white;
  border: none;
}

:where(.featured) .badge {
  display: block;
}

/* Progressive enhancement: style queries override when supported */
@container style(--surface: featured) {
  .button {
    background: var(--brand-accent);
    color: white;
    border: none;
  }

  .badge {
    display: block;
  }
}
```

The selector fallback ties contextual styling to a class name, coupling the component to DOM placement. Once style queries are widely supported, remove the `:where()` rule.
