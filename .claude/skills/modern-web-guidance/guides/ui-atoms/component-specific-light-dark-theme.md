# Component-specific light/dark themes

`color-scheme` is usually set on the root, but individual elements can force a scheme different from the page.
Use it for components that must always use one color scheme (e.g. always dark or light).

Example use cases:
- Elements often dark even on light pages for aesthetics: code blocks, media players, photo galleries
- Media areas designed for light backgrounds (images, videos, illustrations, print previews) can use light mode even on a dark page.
- Elements whose color-scheme a user-level setting controls, such as component previews
- Embeds that do not support both light and dark modes
- Design tools, maps, visualizations, games, etc.

## When to change colors vs. when to force `color-scheme`?

Not every element with lighter text on a darker background in light mode (or darker text on a lighter background in dark mode) needs a different `color-scheme`.
A blue primary button with white text in light mode does not require `color-scheme: dark`.

As a rule, elements with a different `color-scheme` are usually complex surfaces with their own visual context, not simple shallow containers.

Before using a different `color-scheme` on an element, ask:

- Should uncustomized built-in browser UI (e.g. form controls, scrollbars) use that color-scheme or adapt to the page's? If that one, do not set `color-scheme`.
- Should `light-dark()` colors resolve like the rest of the page or use the override? If like the rest of the page, do not set `color-scheme`.
- Should descendants use that `color-scheme`? If not, do not set `color-scheme`.

## Basic implementation

Component-specific overrides are typically used on pages with a global `color-scheme`, though not required.
For page-wide dark mode, see `dark-mode` (via `npx -y modern-web-guidance@latest retrieve "dark-mode"`).

With a page-wide `color-scheme` and sensitive color tokens (e.g. via `light-dark()`), set `color-scheme` on components to override the color mode for that subtree:

```css
pre, code, .dark {
  color-scheme: dark;
}
```

Some browsers automatically adapt components to a different color scheme. To force the specified color scheme in all cases, use `only`: `color-scheme: only dark;` instead of `color-scheme: dark;`.

### Adapting non-color values

`light-dark()` currently works only for colors.

## Best practices

- MANDATORY: Do not set `color-scheme` on elements without a background. This risks mixing background and text colors from different color-schemes and making text unreadable.
- OPTIONAL: You can reuse the page-wide dark mode color pairs, but you _can_ also define different pairs for these components. For example, a dark mode component on a light mode page may be slightly less dark than the same component on an overall dark mode page.

## Known issues to be aware of

### Important gotcha: Inheritance of `light-dark()` colors

`light-dark()` resolves at computed value time.
An inherited `<color>` property set to a `light-dark()` color passes only one of the two colors to descendants, not the `light-dark()` expression.

This includes:
- Built-in inherited color properties: `color`, `accent-color`, `fill`, `stroke`, `text-shadow`, `caret-color`
- Any registered inheritable custom properties with `syntax: <color>` and `inherits: true`
- Any other `<color>` property set to `inherit`

This means you should:
- NOT register custom properties meant to hold *design tokens* (e.g. `--surface-color`) as `<color>`. Tokens must keep `light-dark()` live so descendants can re-resolve them under a different `color-scheme`.
- When setting `color-scheme` on an element, re-specify inherited `<color>` properties that may have `light-dark()` values (directly or via tokens), even if unchanged.
- NOT use `inherit` on `<color>` properties on elements with a `color-scheme` override. It is fine on their descendants.
- DO use registered `<color>` properties for the *opposite* case: when you want to snapshot the ancestor's resolved color and prevent re-resolution under the descendant's `color-scheme`. For example, capture the page background for use elsewhere.
- To animate a color, use a separate `@property`-registered `<color>` property on the animated element. Registration is required for color interpolation. 

Example:

```css
:root {
	--accent-color: light-dark(blue, skyblue);
	--surface-color: light-dark(white, #222);
	--text-color: light-dark(#111, white);

	color-scheme: light dark;
	accent-color: var(--accent-color);
	color: var(--text-color);
}

body {
	/* --surface-color dynamically switches despite being inherited because --surface-color is not registered */
	background: var(--surface-color);
}

pre, code {
	color-scheme: dark;
	background: var(--surface-color);

	/* Without this, accent-color would be blue, not skyblue! */
	accent-color: var(--accent-color);

	/* Without this, text-color would be #111, not white! */
	color: var(--text-color);
}
```

### Issues to be aware of when using color-scheme

- Chrome and Firefox respect `color-scheme` for iframes: they render embedded pages in the correct color scheme and adjust the embedded page's `prefers-color-scheme` media query to match the embedding context's `color-scheme`. Safari does not; it resolves `prefers-color-scheme` to the system setting even inside iframes.
  - If you control both parent and iframe: pass the parent's color scheme to the iframe explicitly, via a URL parameter (`?theme=dark`) at iframe construction or via `postMessage()` (which also lets you react to runtime changes). In the iframe, set a class on `<html>` (and/or `color-scheme` on `:root`) from that signal instead of relying on `prefers-color-scheme`.
  - If you only control the embedded page: there is no reliable way to detect the embedding context's `color-scheme` inside the iframe in Safari. Expose an explicit theme parameter on your embed API (e.g. a query string or `postMessage` protocol) and document it for embedders.

## Fallback strategies

### Fallbacks & browser support for color-scheme

color-scheme: Widely available (Baseline 2022-02-03). Chrome 98 (Feb 2022), Edge 98 (Feb 2022), Firefox 96 (Jan 2022), Safari 13 (Sep 2019).

The `color-scheme` property is progressive enhancement.
Browsers without support ignore it and use their default light-mode UI.

In older browsers, use `prefers-color-scheme` media queries to supply different colors for dark mode preference.

- DO use the media query to switch custom properties on `:root` or `html`
- Avoid the media query on individual components unless the component needs very specific dark mode customization beyond colors.

```css
:root {
  /* Define brand colors for each mode */
  --color-brand-light: #0056b3;
  --color-brand-dark: #00e5ff;
  --color-brand-text-light: white;
  --color-brand-text-dark: #001f24;
  --color-brand: var(--color-brand-light);
  --color-brand-text: var(--color-brand-text-light);

  /* MANDATORY: Fallback for browsers without light-dark support */
  @media (prefers-color-scheme: dark) {
    --color-brand: var(--color-brand-dark);
    --color-brand-text: var(--color-brand-text-dark);
  }

  /* Ignored in older browsers */
  color-scheme: light dark;
}

button.primary {
	background-color: var(--color-brand);
	color: var(--color-brand-text);
}
```

### Fallbacks & browser support for light-dark()

light-dark(): Widely available (Baseline 2024-05-13). Chrome 123 (Mar 2024), Edge 123 (Mar 2024), Firefox 120 (Nov 2023), Safari 17.5 (May 2024).

For browsers that support `color-scheme` but not `light-dark()`, define light and dark versions of colors as custom properties first. Then use the `prefers-color-scheme` media query to set colors for each mode, as below:

```css
:root {
  /* Define browser UI accent color for each mode */
  --brand-accent-light: #0056b3;
  --brand-accent-dark: #00e5ff;
  --accent-color: var(--brand-accent-light);

  /* MANDATORY: Fallback for browsers without light-dark support */
  @media (prefers-color-scheme: dark) {
    --accent-color: var(--brand-accent-dark);
  }

  /* OPTIONAL: use light-dark() for more control of built-in UI colors */
  @supports (color: light-dark(white, black)) {
    --accent-color: light-dark(var(--brand-accent-light), var(--brand-accent-dark));
  }

  /* MANDATORY: Automatically adapt native UI to user system preferences */
  color-scheme: light dark;

  /* Example inherited color property */
  accent-color: var(--accent-color);
}

pre, code {
  color-scheme: dark;

  /* **Mandatory**: any inherited color properties must be set again, even if to the same design tokens */
  accent-color: var(--accent-color);
}
```

