# Using and managing icons

## Choosing an Icon Technique

Icon storage and rendering are separate: an SVG sprite can feed the CSS icon system or be referenced with `<use>`.

* **CSS icon system:** CSS chooses when and which icon shows: a mask for single-color icons or a background image for full-color icons.
* **SVG with `<use>`:** Reuse a symbol when built-in styling suffices. CSS cannot arbitrarily style or animate referenced contents, but inherited and custom properties pass in when the symbol uses them (e.g. `fill="var(--icon-accent, currentColor)"` on a path lets CSS color that part).
* **Inline SVG:** Use for arbitrary styling or animation of SVG contents.
* **`<img>` with CSS filters:** Avoid for recoloring; filters cannot reliably apply an arbitrary CSS color value, so recoloring is cumbersome and inflexible.

Ask: Does CSS need to pick or swap the icon (component defaults, state changes, theming)? If yes, use the CSS icon system. Need to reach inside beyond color? If you control the source, design the symbol with custom properties and use `<use>`; otherwise inline the SVG. Third-party icon sets rarely expose custom properties, so `<use>` gives color and little else.

Give all icons at least 3:1 contrast against their backgrounds in light and dark schemes. See the Contrast section of `color` (via `npx -y modern-web-guidance@latest retrieve "color"`).

### Embedded or remote icons

The CSS icon system and `<use>` accept data URIs, individual files, or sprites. Embedding avoids a request and renders on first paint but bloats CSS/HTML and cannot be cached separately; use it for a few core icons on every page. Individual files cache independently and load on demand, one request each. A sprite is one cacheable request for the set but downloads every icon whether used or not, and `<use>` references only same-origin sprites. Prefer embedding for a few core icons; a sprite or individual files for larger sets.

For pages rendering thousands of icons at once, benchmark the page and assets. A stress test showed a small inline-SVG performance advantage at that scale, but results vary by browser and implementation. [Cloud Four's SVG icon stress test](https://cloudfour.com/thinks/svg-icon-stress-test/)

## Primary Approach: CSS-Driven Icon Engine

Icons are design tokens: each icon is a custom property holding an image; set `--icon-start` or `--icon-end` to show one. Three capabilities power the engine:

* **Registered custom properties (`@property`)** stop `--icon-start` and `--icon-end` inheriting, so a component icon does not cascade to children.
* **Container style queries (`@container style(...)`)** detect an assigned icon and render it with no class or markup changes.
* **CSS masks and `currentColor`** render the icon in a pseudo-element following text color. Size, color, spacing, and vertical offset come from inheritable `--icon-style-*` properties with sensible fallbacks, so an ancestor can restyle a subtree; the `--icon-style-` prefix avoids collisions with `--icon-*` tokens.

### Defining icon design tokens

Define SVG icons and `--icon-style-*` overrides as custom properties using inline SVG data URIs or root-relative URLs (e.g. `url("/icons/trash.svg")`). For external SVG files, use root-relative URLs or embedded data URIs: relative URLs resolve against the using stylesheet, not the defining one, and may resolve to the wrong file in different directories.

A registered `<url>` or `<image>` property keeps a URL relative to its declaring stylesheet. DO NOT register the token as `<image>` with the URL in `initial-value`: Chrome and Safari resolve `initial-value` URLs against the document, so it works only in Firefox. Chrome also resolves `:root` values against the document unless the syntax starts with `<url>`.

When relative URLs are unavoidable (e.g. stylesheets in different directories), register the token with syntax starting with `<url>` and declare the URL on `:root`; it resolves against the declaring stylesheet in every browser:

```css
@property --icon-caret {
  /* The syntax must start with <url>. A syntax that starts with <image> resolves against the document in Chrome. */
  syntax: "<url> | <image> | none";
  inherits: true;
  initial-value: none;
}

:root {
  /* Declared here, the URL resolves against this stylesheet */
  --icon-caret: url("icons/caret.svg");
}
```

Each icon now lives in two places with more boilerplate; use this only for different-directory stylesheets and manageable icon counts. Past about a dozen icons, register `--icon-*` tokens (excluding `--icon-style-*`) with `CSS.registerProperty` from a script using the same syntax. Registered properties are global and do not work in shadow roots; root-relative URLs or data URIs are simpler and work everywhere.

```css
:root {
  /* Optional: override the built-in fallbacks (1em, currentColor, 0.3em, -0.02em) */
  --icon-style-size: 1em;
  --icon-style-spacing: 0.4em;
  --icon-trash: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2'%3E%3Cpath d='M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0-1 14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2L4 6h16Z'/%3E%3C/svg%3E");
  --icon-favorite: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='currentColor'%3E%3Cpath d='M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z'/%3E%3C/svg%3E");
}
```

### Rendering icons from tokens

Set `--icon-start` (leading) or `--icon-end` (trailing) to a token to display an icon. Two CSS pieces render it.

First, register both with `@property`; syntax `"*"` accepts any value. `inherits: false` matters: otherwise a button icon inherits into every descendant and each renders it.

```css
@property --icon-start {
  syntax: "*";
  inherits: false;
}

@property --icon-end {
  syntax: "*";
  inherits: false;
}
```

Second, a container style query detects the property and renders the icon in a pseudo-element. Because `--icon-start` is non-inheriting, the first declaration forwards it with `inherit`; the rest handle sizing, masking, alignment, and spacing. The fill defaults to `currentColor`, so the icon uses text color and follows transitions.

```css
/* Style query for elements configuring a start icon */
@container style(--icon-start) {
  ::before {
    --icon-start: inherit; /* Forward the value inside the query block */
    content: "" / var(--icon-style-alt, "");
    display: inline-block;
    width: var(--icon-style-size, 1em);
    height: var(--icon-style-size, 1em);
    background-color: var(--icon-style-color, currentColor);
    mask: var(--icon-start) no-repeat center / contain;
    /* Center on the cap height, nudged slightly up for optical balance */
    vertical-align: calc(0.5cap - var(--icon-style-size, 1em) / 2 + var(--icon-style-voffset, -0.02em));
    flex: none;
    pointer-events: none;
    forced-color-adjust: none;
  }

  /* Automatically add spacing ONLY if the element has other text or sibling content */
  :where(:not(.icon, :empty))::before {
    margin-inline-end: var(--icon-style-spacing, 0.3em);
  }
}
```


* **`vertical-align`**: `middle` aligns to half the x-height, visibly low for most icon sets. `0.5cap` fixes the icon center as `--icon-style-size` grows; negative `--icon-style-voffset` compensates for visual weight above the icon.
* **`flex: none`**: Empty pseudo-elements have zero minimum size and shrink first in a flex button with long labels. Icon size is a design decision, not a layout negotiation.
* **`pointer-events: none`**: Prevents the icon trapping clicks or becoming `event.target`.
* **`forced-color-adjust: none`**: Forced-colors mode replaces `background-color` and hides masked icons; the mask fill is preserved, and `currentColor` follows forced text color.
* **`content: "" / var(--icon-style-alt, "")`**: Alternative text lets an icon-only control take its accessible name via `--icon-style-alt` (see Icon-Only Controls); empty alt hides decorative icons.

For a trailing icon, use `--icon-end` and `::after` instead of `--icon-start` and `::before`, with `mask: var(--icon-end)` and `margin-inline-start` instead of `margin-inline-end`.

### Standalone and icon-only elements

For standalone or icon-only buttons, apply `.icon` to the empty element (the button for an icon-only control) and set `--icon`. Here `--icon` is high-level; `.icon:empty` maps it to `--icon-start` for a leading icon:

```css
.icon:empty {
  --icon-start: var(--icon);
}
```

## Usage Examples

### Component defaults in the stylesheet

Icons as custom properties participate in the cascade: set an icon on a selector and every match gets it without markup changes:

```css
.button-delete {
  --icon-start: var(--icon-trash);
}

a[href^="http"]:not([href*="example.com"]) {
  --icon-end: var(--icon-external);
}
```

```html
<button class="button-delete">Delete item</button>
```

### Changing icons with state

The icon is a property, so a state change is a CSS override; no second element or class toggle:

```css
.button-expand {
  --icon-start: var(--icon-caret-right);
}

.button-expand[aria-expanded="true"] {
  --icon-start: var(--icon-caret-down);
}
```

`--icon-style-size`, `--icon-style-color`, or `--icon-style-spacing` on a container such as a toolbar restyles every icon inside.

### One-off icons with inline styles

An element with no component rule can set the property inline, e.g. `<button style="--icon-start: var(--icon-trash)">`. Treat this as an escape hatch; once the same icon appears on the same kind of element more than once, move it to a stylesheet rule.

### Icon-Only Controls

Icon-only buttons use `.icon` and `--icon` above. Give the button an accessible name with `aria-label`, or let `--icon-style-alt` supply one; without either, the generated icon is decorative. For standalone informative icons, expose `.icon` with `role="img"` and `aria-label`:

```css
.button-close {
  --icon: var(--icon-close);
  --icon-style-alt: "Close";
}
```

```html
<!-- Icon-only interactive control, icon and name from the stylesheet -->
<button class="icon button-close"></button>

<!-- Icon-only interactive control, named via aria-label -->
<button class="icon" style="--icon: var(--icon-trash);" aria-label="Delete item"></button>

<!-- Standalone informative icon -->
<span class="icon" style="--icon: var(--icon-favorite);" role="img" aria-label="Favorite"></span>
```

## Working with SVG directly

When the CSS icon system does not fit, use inline SVG and `<use>` together. Inline the SVG the first time it appears and reference it with `<use href="#id">` for repeats: no request and no cross-origin restriction. Reserve an external sprite (`<use href="/icons.svg#id">`) for icons shared across many pages.

With `<use>`, referenced content is cloned into a shadow tree, so page CSS cannot select its elements; inheritance reaches it (`color`, `currentColor`, custom properties). Modern CSS can change many SVG geometry attributes, so a controlled icon can expose hooks such as `stroke-width="var(--icon-stroke, 2)"` or `d: var(--icon-path, path(…))`.

Browser support for the css.properties.d capability: Limited availability.
Supported by: Chrome 52 (Jul 2016), Edge 79 (Jan 2020), and Firefox 97 (Feb 2022).
Unsupported in: Safari.

CSS `d` is unsupported in Safari; use this only when that gap is acceptable. If you do not control the icon, inline it.

`<use>` gotchas:

* The `viewBox` must be on the `<symbol>` or referenced `<svg>`. The outer `<svg>` wrapping `<use>` does not inherit it from the reference; set `width` and `height` on the wrapper and keep the `viewBox` with the symbol.
* Styles do not cross in either direction: `<style>` in an external sprite does not apply to the page, and page stylesheets do not apply in the referenced tree. Only inherited and custom properties pass through.
* External references are same-origin only; cross-origin sprites fail silently.
* Sprites inlined into the document share the page `id` namespace, so namespace symbol IDs to avoid collisions.

Mark decorative SVGs with `aria-hidden="true"` and give the containing control an accessible name, as with the CSS icon system.

## Fallback Strategies

### Registered Custom Properties

Baseline status for Registered custom properties: Newly available. It's been Baseline since 2024-07-09.
Supported by: Chrome 85 (Aug 2020), Edge 85 (Aug 2020), Firefox 128 (Jul 2024), and Safari 16.4 (Mar 2023).

Without `@property`, `--icon-start` and `--icon-end` inherit like ordinary custom properties, so an element icon renders on descendants. Reset them on children inside the style query (`@container style(--icon-start) { * { --icon-start: initial; } }`), as the Safari workaround below does.

### Container Style Queries

Baseline status for Container style queries: Newly available. It's been Baseline since 2026-05-19.
Supported by: Chrome 111 (Mar 2023), Edge 111 (Mar 2023), Firefox 151 (May 2026), and Safari 18 (Sep 2024).

Without Container Style Queries, use classes or component selectors as fallback hooks. Keep icon selection in custom properties; inline-style selectors alone miss CSS-assigned icons.

```css
:where(.icon-start, .icon:empty)::before {
  content: image-set(linear-gradient(transparent 0 100%), var(--icon-start)) / var(--icon-style-alt, "");
  /* icon styles */
}

:where(.icon-start)::before {
  --icon-start: inherit;
}

:where(.icon:empty)::before {
  --icon-start: var(--icon);
}

:where(.icon-start:not(.icon, :empty))::before {
  margin-inline-end: var(--icon-style-spacing, 0.3em);
}
```

For trailing icons, use the same class-hook fallback with `.icon-end`, `--icon-end`, and `::after` instead of `.icon-start`, `--icon-start`, and `::before`, and `margin-inline-start` instead of `margin-inline-end`.

When the custom property is unset, `image-set()` makes `content` invalid, falling back to `none` so the pseudo-element disappears without class changes. It does not remove other styles or avoid conflicts with other `::before` or `::after` rules; use these hooks only where those pseudo-elements are available for icons.

### Safari Browser Workarounds

Safari has two icon rendering bugs: WebKit [#301609](https://bugs.webkit.org/show_bug.cgi?id=301609) can stop icons appearing until user interaction, and [#320220](https://bugs.webkit.org/show_bug.cgi?id=320220) also affects rendering. The workaround addresses both:

```css
@keyframes webkit-301609 {}

@supports ((-webkit-nbsp-mode: normal) or (-webkit-touch-callout: none) or (font: -apple-system-body)) and (content-visibility: auto) {
  @layer webkit-301609-fix {
    ::before, ::after {
      animation: webkit-301609 0s;
    }
  }
}
```

The `@supports` query targets Safari only, and `@layer` reduces animation conflicts.

WebKit bug #325900 can prevent a direct `--icon-start` override, such as an icon change on hover, affecting the workaround for non-inheriting registered properties. For Safari, register `--icon-start` as inheriting and reset it on descendants inside the style query:

```css
@supports ((-webkit-nbsp-mode: normal) or
           (-webkit-touch-callout: none) or
           (font: -apple-system-body)) and (content-visibility: auto) {
  /* Override previous declaration */
  @property --icon-start {
    syntax: "*";
    inherits: true;
  }

  @layer webkit-325900-fix {
    @container style(--icon-start) {
      * {
        --icon-start: initial;
      }
    }
  }
}
```

The reset stops the icon value propagating to descendants. Keeping it in a layer lets unlayered icon declarations take precedence.
