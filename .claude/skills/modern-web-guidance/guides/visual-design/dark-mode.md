# Dark mode
`color-scheme` property declares supported color schemes (like light/dark). It tells browser to theme native UI elements—scrollbars, form controls, default canvas background—to match site design and reduce white flashes during initial load.
## Implementation
### 1. Declare supported schemes in HTML
MANDATORY: To prevent "flash of un-themed content" (FOUC), place `<meta>` tag in `<head>` so browser knows supported themes before rendering. This `<meta>` tag sets initial canvas color early, but may not fully eliminate flashes in all browsers/loading conditions.
```html
<!-- MANDATORY: Declare support for both light and dark themes -->
<meta name="color-scheme" content="light dark">
```
### 2. Apply page-wide color scheme to CSS :root or html
MANDATORY: Apply `color-scheme` to `html` element/`:root` pseudo-class. Browsers use root element to determine theme for entire viewport, including root scrollbars and initial "canvas" background. If applied only to `body`, these global UI surfaces may stay in light mode because `body` doesn't control window rendering context.
```css
/* MANDATORY: Apply color-scheme to :root or html for viewport-wide theming */
:root {
  /* MANDATORY: Automatically adapt native UI to user system preferences */
  color-scheme: light dark;
}
```
### 3. Define light and dark color tokens
Use `light-dark()` to define color tokens that adapt automatically to `color-scheme` values. Keep raw color values in separate custom properties for easier combination and fallback behavior. For more control over built-in UI colors like `accent-color`/`scrollbar-color`, authors can optionally add dynamic colors with custom properties and/or `light-dark()`. `light-dark()` picks correct color from computed `color-scheme` and removes redundant media queries, but isn't required for basic implementation.
```css
:root {
  --color-brand-light: oklch(45% 0.23 270);
  --color-brand-dark: oklch(85% 0.15 210);
  --color-brand-text-light: white;
  --color-brand-text-dark: oklch(40% 0.23 270);

  --color-brand: light-dark(var(--color-brand-light), var(--color-brand-dark));
  --color-brand-text: light-dark(var(--color-brand-text-light), var(--color-brand-text-dark));

  /* MANDATORY: Automatically adapt native UI to user system preferences */
  color-scheme: light dark;
}

button.primary {
  /* These automatically adapt to color scheme */
  background-color: var(--color-brand);
  color: var(--color-brand-text);
}
```
OPTIONAL: System colors adapt automatically to `color-scheme` (and other color modes, e.g. Forced colors), like `canvas`, `canvastext`, `accentcolor` (check support), `buttonborder`. They are usually too limited to be useful, except to exactly match default browser UI or as fallbacks/defaults.
#### OPTIONAL: Tailor color pairs to context
Even when overriding system default, use `prefers-color-scheme` media query to define different color pairs that consider browser/OS chrome colors around page (or surrounding page when iframe). E.g., use slightly dimmer light theme when system setting is `dark`, more contrasting dark theme when `light`, so surrounding UI doesn't visually overpower page.
## Fine-grained browser UI customization
Setting `color-scheme` adapts browser UI to color scheme, but OS defaults/system colors may not match website design. Modern browsers expose fine-grained customization hooks for browser UI. Do not reimplement native controls to customize appearance without first exhausting these hooks.
### Setting the accent color
Some browser UI (e.g. Checked checkboxes, sliders) uses accent color. `accent-color` sets a color matching page, like brand color.
```css
html {
  accent-color: light-dark(var(--color-accent-light), var(--color-accent-dark));
}
```
### Issues to be aware of when using accent-color
Browser rendering of `accent-color` varies. For indicators painted over accent-color background, like checkbox marks and radio-button dots, browsers may use different treatments:
- Chromium and Firefox generally select contrasting indicator color.
- Safari may preserve white indicator in light mode/black in dark mode while modifying accent color behind it. This may not give sufficient contrast for every supplied color; test important combinations in Safari, in both schemes. Do not assume Safari chooses best-contrast indicator color.
### Scrollbar colors
Use `scrollbar-color` with `light-dark()` to set custom scrollbar colors adapt to color scheme.
```css
:root {
  --color-scrollbar-track: light-dark(#eee, #222);
  /* Example values: the thumb needs at least 3:1 contrast against the track */
  --color-scrollbar-thumb: light-dark(#6b6b6b, #8a8a8a);
  scrollbar-color: var(--color-scrollbar-thumb) var(--color-scrollbar-track);
}
```
### Issues to be aware of when using scrollbar-color
- Do NOT animate/transition `scrollbar-color`. A [WebKit bug](https://bugs.webkit.org/show_bug.cgi?id=311752) causes scrollbar to flicker on every `scrollbar-color` change.
- Any computed `scrollbar-width` other than `auto` (`thin`/`none`)/computed `scrollbar-color` other than `auto` (including inherited `scrollbar-color`) disables legacy `::-webkit-scrollbar` pseudo-elements on element.
- With overlay scrollbars (like macOS default), `scrollbar-color` styles thumb while scrolling, while track may stay transparent. Ensure thumb color has sufficient contrast against both track color and scrollable container background; don't rely on track to frame thumb.
### Further customization
Most browser UI exposes pseudo-elements for full appearance customization, like:
- `::placeholder`
- `::spelling-error`
- `::grammar-error`
- `::selection`
- `::search-text`
- `::target-text`
- `::file-selector-button` Use `light-dark()` colors on any of these to apply scheme-adaptive colors.
## 4. Varying images for light and dark mode
For CSS images, `light-dark()` can give different image values. IMPORTANT: Both values in `light-dark()` must be same type. Cannot combine color with image. If one of two must be image, wrap color value with `image(<color>)`.
## JS-based theme detection
Do most color scheme branching in CSS; it adapts automatically to changes. Any JS reading `matchMedia("(prefers-color-scheme: dark)").matches` MUST handle its `change` event because system preference can change at any time.
## OPTIONAL: Implementing a color-scheme toggle
To let users manually override system default for this site, implement dark mode toggle. Most sites don't need persistent toggle in site UI. Defaulting to system color scheme is usually enough, optionally with setting in separate settings surface. See `dark-mode-toggle` (via `npx -y modern-web-guidance@latest retrieve "dark-mode-toggle"`) for best practices for dark mode toggle (persistent/not).
## OPTIONAL: Component-specific overrides
Override global theme for specific elements by setting `color-scheme` on them. For more information and gotchas, see `component-specific-light-dark-theme` (via `npx -y modern-web-guidance@latest retrieve "component-specific-light-dark-theme"`).
## Known issues to be aware of
### Issues to be aware of when using color-scheme
- Chrome and Firefox respect `color-scheme` for iframes: They render embedded pages in correct color scheme and adjust embedded page's `prefers-color-scheme` media query to reflect embedding context's `color-scheme`. Safari doesn't; it resolves `prefers-color-scheme` to system setting even inside iframes.
- If control both parent and iframe: Pass parent color scheme to iframe explicitly, via URL parameter (`?theme=dark`) at iframe construction/`postMessage()` (lets react to runtime changes). In iframe, set class on `<html>` (and/or `color-scheme` on `:root`) from signal, not `prefers-color-scheme`.
- If only control embedded page: Cannot reliably detect embedding context's `color-scheme` from inside iframe in Safari. Expose explicit theme parameter on embed API (e.g. Query string/`postMessage` protocol) and document it for embedders.
## Fallback strategies
### Fallbacks & browser support for color-scheme
Color-scheme: Widely available since 2022-02-03. Support: Chrome 98 (Feb 2022), Edge 98 (Feb 2022), Firefox 96 (Jan 2022), and Safari 13 (Sep 2019). `color-scheme` property is progressive enhancement: Unsupported browsers ignore it and use default light-mode UI. To adapt to user preferences in older browsers, use `prefers-color-scheme` media queries to give different colors when dark mode is preferred.
- DO use media query to switch custom properties on `:root`/`html`.
- Avoid media query on individual components unless component needs very specific dark mode customization beyond colors.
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
Light-dark(): Widely available since 2024-05-13. Support: Chrome 123 (Mar 2024), Edge 123 (Mar 2024), Firefox 120 (Nov 2023), and Safari 17.5 (May 2024). For browsers supporting `color-scheme` but not `light-dark()`, define light and dark colors as custom properties first, then use `prefers-color-scheme` media query to set colors for each mode, as in example below:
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
### Fallbacks & browser support for light-dark() image values
Light-dark() image values: Newly available since 2026-09-14. Support: Chrome 150 (Jun 2026), Edge 150 (Jul 2026), Firefox 150 (Apr 2026), and Safari 27 (Sep 2026). For browsers without `light-dark()` image support, use `image-set()` as switch: Give each option `type()` from custom property; set inactive one to unsupported MIME type so browser discards it. Active option gets empty value, so it's plain `image-set()` option with no `type()`. Define switch once on `:root`; each use site then needs only both images inline, like `light-dark()`.
```css
:root {
  --light-type: ;
  --dark-type: type("image/do-not-use");

  /* MANDATORY: Fallback for browsers without light-dark() image support */
  @media (prefers-color-scheme: dark) {
    --light-type: type("image/do-not-use");
    --dark-type: ;
  }
}

.hero {
  background-image: image-set(url(hero-light.png) var(--light-type), url(hero-dark.png) var(--dark-type));

  @supports (background-image: light-dark(url("a"), url("b"))) {
    background-image: light-dark(url(hero-light.png), url(hero-dark.png));
  }
}
```
- Only selected image is downloaded.
- Resolutions still work: `image-set(url(a-1x.png) 1x var(--light-type), url(a-2x.png) 2x var(--light-type), url(b-1x.png) 1x var(--dark-type), url(b-2x.png) 2x var(--dark-type))`.
- DO NOT use `type("")` for active option. Browsers treat empty string as unsupported and drop every option.
- Unlike `light-dark()`, switch doesn't follow `color-scheme` set on subtree. A manual toggle, any subtree setting `color-scheme`, MUST flip `--light-type` and `--dark-type`.
### Alternative: one custom property per image
Simpler when only few images vary, but each image needs its own media query branch, and manual toggle must flip each one.
```css
:root {
  --hero-image: url(hero-light.png);

  @media (prefers-color-scheme: dark) {
    --hero-image: url(hero-dark.png);
  }

  @supports (background-image: light-dark(url("a"), url("b"))) {
    --hero-image: light-dark(url(hero-light.png), url(hero-dark.png));
  }
}

.hero {
  background-image: var(--hero-image);
}
```
### Fallbacks & browser support for image()
Image() isn't natively supported by any major browser yet. Use gradient with single color stop and no positions, e.g. `linear-gradient(blue)`. Css.types.gradient.linear-gradient.single_color_stop capability: Newly available since 2025-04-04. Support: Chrome 135 (Apr 2025), Edge 135 (Apr 2025), Firefox 136 (Mar 2025), and Safari 18.4 (Mar 2025). For broader browser support, explicitly give `0 100%` positions for single color stop, e.g. `linear-gradient(blue 0 100%)`.
### Fallbacks & browser support for scrollbar-color
Scrollbar-color: Newly available since 2025-12-12. Support: Chrome 121 (Jan 2024), Edge 121 (Jan 2024), Firefox 64 (Dec 2018), and Safari 26.2 (Dec 2025). This feature is progressive enhancement and doesn't always need fallbacks. If styling is important and user's Baseline target is "Baseline Widely Available"/earlier, SHOULD include non-standard `::-webkit-scrollbar` pseudo-elements as fallbacks. Place legacy fallbacks after base rule in `@supports not (scrollbar-color: auto)` block to prevent conflicts between standard properties and legacy WebKit selectors in browsers supporting both natively. If setting `scrollbar-width: thin` on scrollable container, reset `scrollbar-width: auto` on same selector inside `@supports not (scrollbar-color: auto)` so browsers supporting `scrollbar-width` without `scrollbar-color` don't suppress `::-webkit-scrollbar` styling. Custom properties defining colors cascade to legacy WebKit selectors automatically; do NOT duplicate them.
```css
/* Legacy fallback for WebKit/Blink browsers */
@supports not (scrollbar-color: auto) {
  .scroller {
    /* Reset scrollbar-width: thin (if set) so it does not disable
       ::-webkit-scrollbar in browsers without scrollbar-color */
    scrollbar-width: auto;
  }

  .scroller::-webkit-scrollbar {
    /* Must define a base size (e.g., 8px for thin or 12px for default) for custom colors to render in WebKit */
    width: 12px;
    height: 12px;
  }

  .scroller::-webkit-scrollbar-thumb {
    background: var(--scrollbar-thumb);
  }

  .scroller::-webkit-scrollbar-track {
    background: var(--scrollbar-track);
  }
}
```
### Fallbacks & browser support for accent-color
Accent-color: Limited availability. Support: Chrome 93 (Aug 2021), Edge 93 (Sep 2021), Firefox 92 (Sep 2021), and Safari 26.2 (Dec 2025). `accent-color` property is progressive enhancement: Unsupported browsers ignore it and use default UI colors.
