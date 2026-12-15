# Build a Card

## Overview

A card groups one related content piece or choice. It is a visual pattern, not a fixed semantic or interaction model: preserve content meaning and match native interaction to purpose.

## Guidelines

Choose content and interaction semantics separately:

- use `<article>` as card root, linked or not;
- use a native link for navigation. When the whole card is one destination, one link may wrap `<article>` only if the card has no other interactive elements (`a`, `button`, `input`, `select`, `textarea`);
- keep independent action links and buttons as separate native controls;
- for a choice card, use a radio or checkbox with an associated `<label>`, or an `option` in a native `<select>`.

Keep media, title, supporting content, and actions in meaningful source order; do not contradict it with CSS `order` (see `css-layout` (via `npx -y modern-web-guidance@latest retrieve "css-layout"`)).

## Implementation

Keep markup minimal and let CSS selectors recognize regions, so simple cards stay simple and rich cards stay possible. A card has up to four regions in this source order; any can be omitted. Regions are direct card children, not grouped in wrappers such as `.card__body`, which prevent selector-based placement/styling. A one-element region is that element: a lone paragraph is `<p>`. Wrap only multi-element regions.

- **Media**: an `<img>`, `<picture>`, `<video>`, or `<svg>` as first child. Add `.media` only for arbitrary hero content that is not one of those elements. Never wrap a plain `<img>` in `.media`.
- **Header**: a heading alone. Use `<hgroup>` only with a subtitle or tagline. Use `<header>` when the region carries more than a title, e.g. a byline or badge. With a primary destination, put the link inside the heading.
- **Content**: a single `<p>`, `<ul>`, or `<dl>` stands alone. For several elements (e.g. multiple paragraphs or a paragraph plus list), group them in one `<div>` so the region is one grid item.
- **Footer**: a `<footer>` of independent actions as native links/buttons. A "read more" link may share the heading URL, but needs a descriptive accessible name starting with visible text. Use visually hidden text (e.g. `Read more<span> about poached eggs</span>`), as identical "read more" links are ambiguous in screen reader link lists. Do not add other footer links repeating the heading URL.

The simplest card is `<article>` containing a heading and paragraph. Choose the link and action pattern matching card behavior. See [Interaction models](#interaction-models).

For card images/video filling a fixed-ratio area, set `aspect-ratio` and `object-fit: cover` on `<img>`/`<video>` itself. This fills without distortion (cropping may occur). Use `.media` container `aspect-ratio` only for other hero content; otherwise preserve intrinsic ratio. Give informative images a text alternative; use `alt=""` for decorative images.

### Adapt to available space

Base layout on card available space, not viewport. To adapt descendants (media, text, actions), make the card the size container (`container-type: inline-size`) and write `@container` rules for its children. Avoid sizing from the grid or list parent: card width can depend on column count, gaps, etc., making parent-based breakpoints noisy.

In narrow containers, stack regions in source order. In wide containers, put media in a side column only for cards with media. Scope with `:has()` on the media child (e.g. `.card:has(> img)`) so column definitions and `grid-column` placements never apply without media. A card without media stays single-column and must not reserve an empty media column.

### Align cards in a grid

When cards in a row share region heights, use `subgrid`: each card spans four shared row tracks (media, header, content, footer), with regions placed by element selector. Treat everything not media, a heading, or `<footer>` as content. Omitting a region leaves its track empty, so remaining regions still align across cards. Each track holds one grid item, so wrap content in `<div>` only when multi-element and cards share tracks. Unaligned cards need no wrapper or subgrid.

## Interaction models

### Content cards

Use `<article>` as card root. Keep links and buttons as separate native controls.

### Single-destination cards

When the whole card is one destination with no independent actions, use one native link wrapping `<article>`. Do not nest other links, buttons, or form controls inside it. Keep "read more" text a plain `<p>` or `<span>`. The link accessible name is all card text, so keep content short. With much text or other actions, use the stretched-link pattern below so only the heading links:

```html
<a href="/recipes/poached-eggs">
  <article class="card">
    <h3>Poached eggs</h3>
    <p>Two poached eggs served on toasted sourdough.</p>
  </article>
</a>
```

### Clickable cards with independent actions

If a card click triggers an action instead of navigation, use `<button>` instead of a link.

When a content card links to a primary destination, contains other interactive elements, and must be clickable as a whole:
- Use one opt-in on the primary link: put `.card-link` on exactly one link per card (the heading link). Footer and other links never get it, or each stretches its own overlay and the last captures the whole card.
- Link the title and stretch the pointer hit area across the card with `::after`

```css
.card:has(a.card-link) {
	position: relative;
}

.card a.card-link::after {
	content: "";
	position: absolute;
	inset: 0;
}
```

- Raise interactive elements with `position: relative; z-index: 1` so they remain operable. Target element types (e.g. `a, button`), not opt-in classes.
- Do NOT apply `z-index` to entire containers; they would capture pointer events with no action.

```css
.card:has(a.card-link) {
	/* Keep other interactive elements above the overlay */
	a:not(.card-link), button, input, x-button {
	    position: relative;
	    z-index: 1;
	}
}
```

- Style the card itself on hover/focus, not the stretched link:

```css
.card {
	a.card-link {
		&:focus-visible {
			outline: none; /* Draw it on the card instead */
		}
	}
	
	&:has(a.card-link:focus-visible) {
		/* Focus ring */
	}

	&:has(a.card-link:hover) {
		/* Hover styles */
	}
}

```

### Choice cards

For predefined choice cards, use `<label class="card">` with a checkbox or radio as direct child.

Style the selected card with `:has(:checked)`. Never change layout-affecting properties (`border-width`, `padding`, `font-weight`) on selection, as the card and neighbors jump. Draw emphasis with `outline`, `box-shadow`, or a transparent border that changes only color:

```css
.card {
  border: 2px solid transparent;

  &:has(> :checked) {
    border-color: var(--accent);
  }
}
```

The visible checkbox/radio is itself a non-color selection indicator, so color change alone suffices. If visually hidden (keep focusable and in the accessibility tree, never `display: none`), add a non-color layout-neutral indicator such as a check icon or thicker `outline`.

When choices belong in a dropdown picker with cards as options, use native `<select>` with `appearance: base-select` and style `::picker(select)` and `<option>`. Do not replace the select with `<div>` cards. See `custom-select-picker-layouts` (via `npx -y modern-web-guidance@latest retrieve "custom-select-picker-layouts"`) for details and fallbacks.
