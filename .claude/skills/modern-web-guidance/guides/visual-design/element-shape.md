# Non-rectangular element shapes

Shape the element with CSS, without nested elements, images, or SVG backgrounds. Pick the simplest outline tool; only some also reshape borders and shadows.

To clip or mask content without shaping the outline, including animated reveals and soft or textured edges, see `complex-shapes` (via `npx -y modern-web-guidance@latest retrieve "complex-shapes"`). For masked notches or knockout cutouts, see `shaped-cutouts` (via `npx -y modern-web-guidance@latest retrieve "shaped-cutouts"`).

## Notes that apply across all shapes

Three properties shape non-rectangular elements: `corner-shape`, `border-shape`, `border-radius`.
`border-shape` takes any `<shape>` value (e.g. `shape()`, `polygon()`) and requires uniform single-width single-color borders.
Another form takes two `<shape>` values: inner and outer border edges.

`corner-shape` works with `border-radius`: radius sets size, `corner-shape` sets corner shape (`round` default).
`corner-shape` allows different shapes per corner.

Unlike `clip-path` (which cuts borders, shadows, outlines), all three follow the shape.
Content still lays out in a rectangular box, not the non-rectangular shape. Add enough padding to prevent overflow.

If `corner-shape` or `border-shape` can produce a shape, prefer `corner-shape`.
It supports variable border widths/colors, has slightly wider browser support, and often gives the same result in less code.

`border-shape` produces all `corner-shape` shapes plus more complex ones.
Use custom properties for changeable parameters; this also makes shapes readable.

## Circles, ellipses and other curved shapes

- Circle: `border-radius: 50%` with `aspect-ratio: 1`, so computed width equals height.
- Pill: `border-radius: calc(infinity * 1px)`, never a large fixed pixel value.
- Ellipse: `border-radius: 50%` on a non-square element.
- Soft, iOS-style rounded corners: `corner-shape: squircle`.

### Irregular blobs

Use irregular horizontal and vertical radii with different percentages per corner, via slash syntax (`horizontal radii / vertical radii`) or `border-*-radius` longhands. Radii per side must total `100%` so curves meet without straight segments.

#### Optional: Introducing randomness across multiple blobs

Hardcoded percentages can look organic, but all blobs match; use `random()` per element.

Important: For per-side random values with opposite sides totaling 100%, use registered custom properties. `random()` then resolves at the custom property declaration, not `border-radius`.

```css
/* Same for --blob-right, --blob-bottom, --blob-left */
@property --blob-top {
	syntax: "<percentage>";
	inherits: false;
	initial-value: 30%; /* Use different initial values for each property, e.g. 35%, 40%, 45% */
}
```

Do NOT use `random()` in `initial-value`. It is not computationally independent and is invalid.
Use it directly on the element instead:

```css
.blob {
	--blob-top: random(25%, 75%);
	--blob-right: random(25%, 75%);
	--blob-bottom: random(25%, 75%);
	--blob-left: random(25%, 75%);

	border-top-left-radius: var(--blob-top) var(--blob-left);
	border-top-right-radius: calc(100% - var(--blob-top)) var(--blob-right);
	border-bottom-right-radius: calc(100% - var(--blob-bottom)) calc(100% - var(--blob-right));
	border-bottom-left-radius: var(--blob-bottom) calc(100% - var(--blob-left));
}
```

Alternatively, skip registration and give each `random()` an element-scoped name, e.g. `--blob-top: random(--blob-top element-scoped, 25%, 75%)`.
All `random()` functions with that name then give the same value on that element.
Use only when registration is unavailable (e.g. shadow DOM styles, where `@property` is ignored):

- Pseudo-elements and descendants referencing the properties get their own random values, not the element values. Registered properties resolve once and pass the value down with `inherits: true`.
- No initial values double as fallback; add one explicitly (see Fallbacks).
- Range changes repeat name and `element-scoped` every time, not just `random(10%, 90%)`.
- Omitting `element-scoped` fails silently: a bare name is shared page-wide, so all blobs get one shape.


## Polygons, including triangles, diamonds, slanted rectangles

Use `corner-shape: bevel` with `border-radius` when orienting the polygon puts every vertex on its bounding box (`rotate` restores orientation). Covers all triangles, all convex quadrilaterals, some convex 5–8-sided polygons.
Use longhands for readable complex `border-radius`. Use logical properties (e.g. `border-start-start-radius`) to mirror in RTL.

Use `border-shape: polygon()` otherwise, or with `round` for rounded polygons (`corner-shape: bevel` cannot).
Round vertices with `polygon(round <length>, ...)`: one radius for all vertices. For per-vertex radii, use `shape()` with `arc` segments per vertex.

### Triangles

For a triangle with bottom base, set width to base length and height to triangle height. Position the apex on the top edge:

```css
--apex-x: 30%; /* apex position from the left, as a percentage of the base (0%–100%) */
border-top-left-radius: var(--apex-x) 100%;
border-top-right-radius: calc(100% - var(--apex-x)) 100%;
corner-shape: bevel;
```

`50%` gives an isosceles triangle. `0%` and `100%` give right triangles with the right angle at bottom left and bottom right. The apex cannot overhang the base; use the longest side as base for obtuse triangles.

Aspect ratio (base / height) and apex position determine the triangle shape.
E.g. `aspect-ratio: 2 / sqrt(3)` with `--apex-x: 50%` creates an equilateral triangle.

### Diamonds

Set width and height to the diagonal lengths, then:

```css
border-radius: 50%;
corner-shape: bevel;
```

`aspect-ratio: 1` creates a perfect diamond.

### Slanted rectangles (parallelograms)

For a known horizontal slant offset (top edge shift relative to bottom edge), use it as the horizontal radius:

```css
--slant-offset-x: 20px;
border-top-left-radius: var(--slant-offset-x) 100%;
border-bottom-right-radius: var(--slant-offset-x) 100%;
corner-shape: bevel;
```

For an angle, offset also depends on proportions. One way to set them is the horizontal-side to slanted-side ratio:

```css
--angle: 60deg; /* acute interior angle */
--side-ratio: 2; /* horizontal side / slanted side */
--offset: calc(100% * cos(var(--angle)) / (var(--side-ratio) + cos(var(--angle))));

aspect-ratio: calc((var(--side-ratio) + cos(var(--angle))) / sin(var(--angle)));
border-top-left-radius: var(--offset) 100%;
border-bottom-right-radius: var(--offset) 100%;
corner-shape: bevel;
```

## Arrows, chevrons, pointers

For a one-pointed-end rectangle (e.g. tags, "next" buttons) without rounding, use `corner-shape`:

```css
--slant-offset-x: 1em;
corner-shape: bevel;
border-top-right-radius: var(--slant-offset-x) 50%;
border-bottom-right-radius: var(--slant-offset-x) 50%;
```

Combine with `notch` corners on the other side for an arrow shaft:

```css
--head-length: 1em;
--shaft-thickness: 40%; /* relative to the element's height */
--shaft-inset: calc((100% - var(--shaft-thickness)) / 2);

corner-shape: notch bevel bevel notch; /* top-left, top-right, bottom-right, bottom-left */
border-top-left-radius: calc(100% - var(--head-length)) var(--shaft-inset);
border-bottom-left-radius: calc(100% - var(--head-length)) var(--shaft-inset);
border-top-right-radius: var(--head-length) 50%;
border-bottom-right-radius: var(--head-length) 50%;
```

For rounding and/or a back notch, use `border-shape` instead:

```css
--slant-offset-x: 1em;
--radius: 0.2em;
border-shape: polygon(
	round var(--radius),
	0 0,
	calc(100% - var(--slant-offset-x)) 0,
	100% 50%,
	calc(100% - var(--slant-offset-x)) 100%,
	0 100%,
	var(--slant-offset-x) 50% /* notch at the back; omit this vertex for a flat back */
);
```

`round` rounds every vertex, including tip and notch interior. For selected corners, use `shape()` with `arc` commands.

If the notch is vertical, a similar technique gives a ribbon shape.

## Rectangles with cutouts or protrusions, including tickets, coupons, speech bubbles

A rectangle (rounded or not) with something removed from an edge (scoops, notches) or added (tails, tabs).
Both use one operation: trace the rectangle as one path with `border-shape: shape()`, replacing part of an edge with an inward detour (cutout) or outward detour (protrusion).

A plain rectangle is `shape(from 0 0, hline to 100%, vline to 100%, hline to 0, close)`.
A rounded rectangle adds an `arc` at each corner:

```css
--radius: 1em;
border-shape: shape(
	from var(--radius) 0,
	hline to calc(100% - var(--radius)), /* top edge */
	arc to 100% var(--radius) of var(--radius) cw,
	vline to calc(100% - var(--radius)), /* right edge */
	arc to calc(100% - var(--radius)) 100% of var(--radius) cw,
	hline to var(--radius), /* bottom edge */
	arc to 0 calc(100% - var(--radius)) of var(--radius) cw,
	vline to var(--radius), /* left edge */
	arc to var(--radius) 0 of var(--radius) cw,
	close
);
```

To add a cutout or protrusion, split that edge `hline` or `vline` in two; put the detour between halves.
Do NOT draw a cutout or protrusion as a separate closed path: borders draw around each path separately, so outlines cross at joins.

- Express each detour relative to its edge position; moving it then does not change its shape.
- Keep detours within their edge. Clamp size and position to avoid passing corners.
- Protrusions: keep the path inside the element box by insetting that edge and adding padding. Outside the box, border/shadow draw but background does not, leaving an empty outline; it is not clickable and disappears in the `clip-path` fallback.
- Cutouts: add padding on that side at least the cutout depth, on top of regular padding, to keep content clear.

### Example cutout: tickets or coupons

For uniform scoop edges on all four corners, use a fixed `border-radius` with `corner-shape: scoop`.
For scoop cutouts in the middle of left and right sides:

```css
--ticket-scoop-radius: 1em;
padding-inline: calc(1em + var(--ticket-scoop-radius)); /* regular padding + room for the scoops */
border-shape: shape(
	from 0 0,
	hline to 100%,
	/* start scoop */
	vline to calc(50% - var(--ticket-scoop-radius)),
	arc to 100% calc(50% + var(--ticket-scoop-radius)) of 1px ccw,
	/* end scoop */
	vline to 100%, hline to 0,
	/* start scoop */
	vline to calc(50% + var(--ticket-scoop-radius)),
	arc to 0 calc(50% - var(--ticket-scoop-radius)) of 1px ccw,
	/* end scoop */
	close
);
```

Always use a tiny nonzero arc radius like `of 1px` for scoops, even with a known scoop radius. Do NOT repeat the scoop radius after `of`.
Endpoints define each semicircle; an undersized arc radius scales up to reach its endpoint, so specify the scoop radius once.

If the radius exceeds half element height, the outline overshoots top and bottom edges. Clamp it so scoops shrink to fit:

```css
/* 50% is half the element's height, since this is only used in vertical coordinates */
--ticket-scoop-radius-clamped: min(var(--ticket-scoop-radius), 50%);
```

Then use `--ticket-scoop-radius-clamped` instead of `--ticket-scoop-radius` in shape coordinates (not padding, where `50%` is width).

Do NOT use the clamped radius after `of`. A percentage there resolves against a length from width and height, so it cannot express half the height.

### Example protrusion: speech bubble tail

The tail is three points on the bottom edge:

```css
--radius: 1em;
--tail-width: 2em; /* width of the tail's base */
--tail-height: 1.5em; /* how far the tip protrudes */
--tail-position: 30%; /* center of the tail's base along the edge */
--tail-skew: -1em; /* offset of the tip from the center of the base; 0 for a symmetric tail */
--body-bottom: calc(100% - var(--tail-height));
/* Keeps the tail's base clear of the rounded corners */
--tail-x: clamp(var(--radius) + var(--tail-width) / 2, var(--tail-position), 100% - var(--radius) - var(--tail-width) / 2);

padding-block-end: calc(1em + var(--tail-height)); /* regular padding + room for the tail */
border-shape: shape(
	from var(--radius) 0,
	hline to calc(100% - var(--radius)),
	arc to 100% var(--radius) of var(--radius) cw,
	vline to calc(var(--body-bottom) - var(--radius)),
	arc to calc(100% - var(--radius)) var(--body-bottom) of var(--radius) cw,
	/* Tail */
	hline to calc(var(--tail-x) + var(--tail-width) / 2),
	line to calc(var(--tail-x) + var(--tail-skew)) 100%,
	line to calc(var(--tail-x) - var(--tail-width) / 2) var(--body-bottom),
	/* End tail */
	hline to var(--radius),
	arc to 0 calc(var(--body-bottom) - var(--radius)) of var(--radius) cw,
	vline to var(--radius),
	arc to var(--radius) 0 of var(--radius) cw,
	close
);
```

## Fallbacks

For each feature, pick the simplest fallback that serves the design:

1. **Do nothing** if the shape is decorative and the default fallback (rectangle, rounded or not) is acceptable or close.
2. **Recreate the shape with `clip-path`** if the shape carries meaning (e.g. an arrow or speech bubble tail) or is essential.

### Recreating a shape with `clip-path`

`clip-path` hides what is outside the shape; it does not reshape the element. In fallback:

- Borders and box shadows cut off. Make the border transparent and remove `box-shadow`. If a shadow is essential, move background and `clip-path` to a `::before` pseudo-element and apply `filter: drop-shadow()` to the element.
- Focus outlines cut off too. Use an inside-shape indicator (e.g. negative `outline-offset`).
- Anything outside the shape clips, including absolutely positioned descendants such as badges.

Store the shape in a custom property shared by shape and fallback so they cannot drift apart:

```css
.tag {
	--shape: polygon(0 0, calc(100% - 1em) 0, 100% 50%, calc(100% - 1em) 100%, 0 100%);

	@supports (border-shape: circle(50%)) {
		border: 2px solid;
		box-shadow: 0 0.5em 1em rgb(0 0 0 / 0.2);
		border-shape: var(--shape);
	}

	@supports not (border-shape: circle(50%)) {
		clip-path: var(--shape);
	}
}
```


### `border-shape`

Support for border-shape: Limited availability.
Supported: Chrome 147 (Apr 2026), Edge 147 (Apr 2026).
Unsupported: Firefox, Safari.

If your Baseline target lacks `border-shape` and the shape is essential, use `clip-path` inside `@supports not (border-shape: circle(50%))` as above.
The same shape value works in both properties.

### `corner-shape`

Support for corner-shape: Limited availability.
Supported: Chrome 139 (Aug 2025), Edge 139 (Aug 2025).
Unsupported: Firefox, Safari.

If the same `border-radius` with regular rounded/elliptical corners works as fallback, do nothing; unsupporting browsers ignore `corner-shape`.
For `squircle` and `superellipse()`, plain rounded corners are usually acceptable degradation.

If a rectangle is a better fallback, gate `border-radius` behind `@supports (corner-shape: bevel)` (use your `corner-shape` value).

If the shape is essential, recreate it with `clip-path` inside `@supports not (corner-shape: bevel)`:

- `bevel` and `notch` corners: use `polygon()` with the same vertices.
- `scoop` corners: use `shape()` with one inward `arc` per corner.

Use the same custom properties for corner sizes in `border-radius` and fallback shape.
`border-radius` scales overlapping radii down, but shape coordinates stay as-is. Clamp each (e.g. `min(var(--corner-size), 50%)`).
If `border-radius` uses logical properties, the fallback shape also needs `:dir(rtl)` mirroring, as shape coordinates are always physical.


### `shape()`

Baseline status for shape(): Newly available since 2026-02-24.
Supported: Chrome 135 (Apr 2025), Edge 135 (Apr 2025), Firefox 148 (Feb 2026), Safari 18.4 (Mar 2025).

If your Baseline target lacks `shape()`, use `polygon()` with the same outline in `clip-path` fallback, replacing curves with straight edges.
Gate the `shape()` version behind `@supports (clip-path: shape(from 0 0, line to 100% 100%))`.

### Rounded polygons

Support for polygon() round keyword: Limited availability.
Supported: Chrome 150 (Jun 2026), Edge 150 (Jul 2026).
Unsupported: Firefox, Safari.

If your Baseline target lacks `polygon(round <length>, ...)` and sharp vertices are acceptable degradation, move rounding to a custom property applied only when rounded polygons are supported.

```css
--polygon-rounding: ;
--shape: polygon(var(--polygon-rounding) 0 0, 100% 0, 50% 100%);

@supports (clip-path: polygon(round 5px, 0 0, 100% 0, 50% 100%)) {
	--polygon-rounding: round .3em, ; /* include the trailing comma! */
}
```

If rounding is essential, use `shape()` with an `arc` per vertex.

### `random()`

Support for random(): Limited availability.
Supported: Chrome 156 (Oct 2026), Edge 156 (Oct 2026), Firefox 161 (Nov 2026).
Unsupported: Safari.

If `random()` is unsupported, declarations are ignored and initial values apply, so they also serve as fallbacks.

If custom properties are not registered, there are no initial values. An unsupported `random()` invalidates every declaration referencing them (the blob becomes a rectangle).
Declare static values first; use `random()` only where supported:

```css
.blob {
	--blob-top: 30%;
	--blob-right: 35%;
	--blob-bottom: 40%;
	--blob-left: 45%;

	@supports (width: random(1px, 2px)) {
		--blob-top: random(--blob-top element-scoped, 25%, 75%);
		--blob-right: random(--blob-right element-scoped, 25%, 75%);
		--blob-bottom: random(--blob-bottom element-scoped, 25%, 75%);
		--blob-left: random(--blob-left element-scoped, 25%, 75%);
	}
}
```

If randomness is essential, use JS `Math.random()` for `--blob-top` etc. values on the element.
