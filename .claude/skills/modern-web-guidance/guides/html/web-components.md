# Web Components Orientation

Web Components are Custom Elements, Shadow DOM, and HTML Templates: platform primitives for reusable, framework-agnostic components whose markup and styles stay encapsulated from document. Use them for design systems, embeddable widgets, and self-contained UI.

Each guide restates its context and unique APIs and pitfalls.

## Decide whether you even need a custom element

Use custom element only for encapsulated behavior, lifecycle, or reusable JS-backed tag API. Do not build one when:

- Plain HTML element with CSS suffices. Styled `<button>` or `<details>` is more accessible and cheaper.
- Thing is purely presentational with no behavior. Class on native element is more performant and scopable with `@layer` or `@scope`.
- You only need server-side style scoping with no interactivity; scoped stylesheet or Declarative Shadow DOM (without upgrade) may suffice.

When `<my-button>` wrapper *is* warranted—for shared styling hooks, extra markup, or behavior native element cannot express—wrap real `<button>` instead of re-implementing it (see `styling-web-components` (via `npx -y modern-web-guidance@latest retrieve "styling-web-components"`) for forwarding styles to internal native element).

Test: do you need encapsulated state, scriptable API, or behavior native element cannot express? Different look is not enough. Like/favorite toggle qualifies: latched domain state, exposed as styling hook, with its own `change` event—none of which styled `<button>` provides. Pressed color change does not: use `<button>` + CSS. Model state with custom state or attribute as appropriate (see `custom-elements` (via `npx -y modern-web-guidance@latest retrieve "custom-elements"`)).

## Match the tool to the codebase

Custom element use depends on project context. When in doubt, lighter option (native element, CSS, server template) is usually right; promote later if reuse or behavior demands it. Heuristics in rough priority:

- Codebase has component model (React, Vue, Svelte, …). Default to its component for in-app UI. Use custom element only when it must escape or outlive framework: design-system primitive shared across apps or frameworks, widget in markup framework does not control, or plain-HTML output (email, CMS, SSR fragments). Do not build parallel component system for ordinary in-app views.
- No tooling, mostly static markup. Prefer plain HTML + CSS, or server template/partial. Custom element earns its keep only for real behavior, lifecycle, or JS-backed tag API—not shared markup, which server include or `<template>` provides without JS.
- Static site generator with islands of interactivity. Render markup statically; reserve custom element for interactive part. For "lots of markup, little interactivity," keep markup in Light DOM (or Declarative Shadow DOM) and let small custom element enhance it progressively instead of re-rendering from JS.
- You could push built-in element further. Push native element (CSS, few listeners, occasional pseudo-element) before using custom element; platform accessibility and behavior stay free. Cross over when workarounds stop being maintainable—when fighting built-in behavior or authoring gets worse than clean component API. Needing little JS on built-in is not itself reason to replace it.

## Cross-cutting rules

These hold across every guide below:

- MANDATORY: tag name must be kebab-case with at least one hyphen (e.g. `my-element`). - MANDATORY: call `super()` first in constructor, before touching `this`; calling it after statement reading or writing `this` throws.
- MANDATORY: use semantic elements (`<button>`, `<nav>`, `<ul>`) inside shadow templates. Most shadow-tree accessibility failures come from non-semantic markup; slot does not change role of what it projects.
- MANDATORY: ARIA `id` references (`aria-labelledby`, `aria-describedby`, `aria-controls`) cannot cross shadow boundary; referencing element and `id` must live in same tree.
- MANDATORY: attach shadow roots with `attachShadow({ mode: 'open' })` (or `shadowrootmode="open"` for Declarative Shadow DOM); `mode: 'closed'` hides `element.shadowRoot` from page scripts, test harnesses, and automated accessibility checkers walking shadow trees.
- Avoid *customized built-in elements* (`extends HTMLButtonElement` with `is="…"`); Safari has permanently declined to ship them.

## Use-case guide matrix

Identify task and retrieve its guide:

| If you need to… | Retrieve |
| :--- | :--- |
| Define a new semantic tag with behavior and lifecycle | `custom-elements` (via `npx -y modern-web-guidance@latest retrieve "custom-elements"`) |
| Scope styles and markup to a component, and project consumer content into it | `shadow-dom` (via `npx -y modern-web-guidance@latest retrieve "shadow-dom"`) |
| Render a component's shadow tree on the server (SSR) without a flash of unstyled content | `prerendering-custom-elements` (via `npx -y modern-web-guidance@latest retrieve "prerendering-custom-elements"`) |
| Style across the shadow boundary (theming, `::part`, custom properties) | `styling-web-components` (via `npx -y modern-web-guidance@latest retrieve "styling-web-components"`) |
| Submit a custom control's value to a surrounding `<form>` | `form-associated-custom-elements` (via `npx -y modern-web-guidance@latest retrieve "form-associated-custom-elements"`) |
| Make a custom element accessible (roles, focus, ARIA across shadow roots) | `accessible-web-components` (via `npx -y modern-web-guidance@latest retrieve "accessible-web-components"`) |
