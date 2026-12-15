# Accordion

Build accordions from adjacent `details` elements.

If the accordion is a distinct page section, group its items in an element with an accessible name, e.g. a `section` labeled by the group heading.

```html
<section class="accordion" aria-labelledby="faq-heading">
	<h2 id="faq-heading">Frequently Asked Questions</h2>
	<details>
		<summary>Lorem ipsum dolor sit amet?</summary>
		<!-- answer 1 -->
	</details>
	<details>
		<summary>Consectetur adipiscing elit?</summary>
		<!-- answer 2 -->
	</details>
</section>
```

Warning: Don't put headings inside `summary`. JAWS and TalkBack expose `summary` as a button and drop inner headings, so users can't navigate items by heading. If each item needs its own heading, build a custom accordion (see below).

Accessibility notes:
- Don't wrap every small accordion in a landmark or `region`; this adds navigation noise for screen reader users.
- Don't add arrow key navigation, roving `tabindex`, or `Home`/`End` handling. Accordion content often scrolls; arrow keys on a focused trigger scroll for keyboard users.
- If an accordion-wide heading is undesirable, use an `aria-label` on the container for an accessible group name.

## Exclusive accordions

An exclusive accordion allows only one open item.

To make one, add the same `name` to each `details` element in the group. Don't use that `name` elsewhere unless intended for the same group.

```html
<section class="accordion" aria-labelledby="faq-heading">
	<h2 id="faq-heading">Frequently Asked Questions</h2>
	<details name="faq-question">
		<summary>Lorem ipsum dolor sit amet?</summary>
		<!-- answer 1 -->
	</details>
	<details name="faq-question">
		<summary>Consectetur adipiscing elit?</summary>
		<!-- answer 2 -->
	</details>
</section>
```

Avoid exclusive accordions; they can hurt user experience:
- Users sometimes reference multiple open items, which exclusive accordions prevent.
- They can shift content out of view, causing problems for screen magnifier users.

### Keeping one item always open

To require one item always open, stop the open item's `summary` from closing it and expose it as disabled; opening another still closes it through `name`. Users then can never reclaim the space, so use it only when the layout needs an open item.

```html
<section class="accordion always-open" aria-labelledby="plans-heading">
	<h2 id="plans-heading">Plans</h2>
	<details name="plan" open>
		<!-- Mirrors the open state; the script keeps it in sync -->
		<summary aria-disabled="true">Basic</summary>
		<!-- Basic plan -->
	</details>
	<details name="plan">
		<summary>Pro</summary>
		<!-- Pro plan -->
	</details>
</section>
```

```javascript
// Enter and Space on a summary also dispatch click, so this covers keyboard too
document.addEventListener("click", event => {
	if (event.target.closest(".accordion.always-open details[open] > summary")) event.preventDefault();
});

// toggle does not bubble, hence capture
document.addEventListener("toggle", event => {
	if (!event.target.matches(".accordion.always-open details")) return;
	event.target.querySelector(":scope > summary").setAttribute("aria-disabled", event.target.open);
}, { capture: true });
```

Keep the disabled `summary` focusable so focus isn't lost when the just-opened item becomes disabled; exclude it from hover and pointer styles so it looks unclickable:

```css
/* :where() keeps the guard from raising specificity */
summary:where(:not([aria-disabled="true"])) {
	cursor: pointer;

	&:hover {
		background: var(--color-hover);
	}
}
```

## Optional: Expand/Collapse All button

For non-exclusive accordions, one expand/collapse-all button can improve experience. Give it `aria-expanded` synced with items so screen readers announce changes (VoiceOver doesn't reliably announce label changes alone). Mark it expanded only when all items are open; in a mixed state it reads "Expand all" and pressing opens everything.

```html
<section class="accordion" id="support-accordion" aria-labelledby="support">
	<h2 id="support">Support</h2>
	<button type="button" commandfor="support-accordion" command="--toggle-all" aria-expanded="false">
		<span class="expand">Expand all</span>
		<span class="collapse">Collapse all</span>
	</button>
	<!-- Accordion items -->
</section>
```

```css
/* Show the label for the action the button will perform */
[command="--toggle-all"][aria-expanded="true"] .expand,
[command="--toggle-all"][aria-expanded="false"] .collapse {
	display: none;
}
```

```javascript
document.addEventListener("command", event => {
	if (event.command !== "--toggle-all") return;
	const expand = event.source.getAttribute("aria-expanded") !== "true";

	// Command events fire on the commandfor target
	for (const details of event.target.querySelectorAll(":scope > details")) {
		details.open = expand;
	}
}, { capture: true }); // Command events do not bubble, hence capture

// Items also open and close individually, so derive the button state from them
document.addEventListener("toggle", event => {
	if (!event.target.matches(".accordion > details")) return;
	const accordion = event.target.parentElement;
	const button = accordion.querySelector(':scope > [command="--toggle-all"]');
	if (!button) return;

	const items = accordion.querySelectorAll(":scope > details");
	button.setAttribute("aria-expanded", Array.prototype.every.call(items, details => details.open));
}, { capture: true }); // toggle does not bubble, hence capture
```

Separate buttons improve discoverability but hurt feedback: in some states one produces no visible result, and accessible disabling adds complexity.

## Styling

Disclosed content lives in `::details-content`. Closed content uses `content-visibility: hidden`, not `display: none`, keeping it findable and animatable. Style item on `details`, trigger on `summary`, content on `details::details-content`.

### Customizing the marker

`summary` is a list item, so its triangle is a `::marker`. Remove it with `list-style: none` and draw your own with `::before`, which unlike `::marker` can be sized, positioned, and animated. Render the icon as a mask to follow text color; rotate it closed so one icon serves both states and writing directions. See `icons` (via `npx -y modern-web-guidance@latest retrieve "icons"`) for CSS icons.

Keep the marker next to the label, not at the opposite summary edge, especially for wide accordions: a distant marker is harder to associate and falls outside low-vision or screen-magnifier view. Right before the label beats right after for vertical scanning.

```css
summary {
	/* Removes the default triangle */
	list-style: none;
	display: flex;
	align-items: center;
	gap: 0.5ch;

	&::before {
		content: "";
		inline-size: 1em;
		block-size: 1em;
		flex-shrink: 0;
		background-color: currentColor;
		/* Example chevron pointing down, the open state; any single-color SVG works */
		mask: url("icons/chevron-down.svg") no-repeat center / contain;
		/* Closed: point toward the inline end */
		rotate: -90deg;
	}

	&:dir(rtl)::before {
		rotate: 90deg;
	}

	/* Rotate rather than swap icons, so the change can animate */
	details[open] > &::before {
		rotate: 0deg;
	}

	@media (prefers-reduced-motion: no-preference) {
		&::before {
			transition: rotate 0.2s;
		}
	}
}
```

### Slide up/down animation

To animate opening and closing, transition `block-size` between `0` and its intrinsic size, and transition `content-visibility` discretely so content stays rendered until collapse finishes.

```css
details::details-content {
	/* Lets block-size transition to and from its intrinsic auto size */
	interpolate-size: allow-keywords;
	overflow: clip;
	/* Keeps layout containment constant across states; otherwise content-visibility toggling it
	   makes the transition jitter when the content has outward margins (e.g. a nested p) */
	contain: layout;
}

details:not([open])::details-content {
	block-size: 0;
}

/* Only animate for users who have not asked for reduced motion */
@media (prefers-reduced-motion: no-preference) {
	details::details-content {
		transition: block-size, content-visibility, display;
		/* Example duration; match the surrounding motion design */
		transition-duration: 0.3s;
		transition-timing-function: ease-in-out;
		/* Defers content-visibility: hidden until the collapse ends */
		transition-behavior: allow-discrete;
	}
}
```

See `animate-to-intrinsic-sizes` (via `npx -y modern-web-guidance@latest retrieve "animate-to-intrinsic-sizes"`) for details.

## Excluding a `details` element’s contents from find-in-page

To exclude closed `details` content from find-in-page, use `display: none`. To keep the slide animation, set the collapsed size in `@starting-style`. See `animate-element-entry-exit` (via `npx -y modern-web-guidance@latest retrieve "animate-element-entry-exit"`) for details.

```css
.accordion.unsearchable > details {
	/* Excludes the contents from find-in-page */
	&:not([open])::details-content {
		display: none;
	}

	/* Where the opening transition starts from, since display: none has no size */
	&[open]::details-content {
		@starting-style {
			block-size: 0;
		}
	}
}
```

## Custom accordion

Use a custom accordion only when each item is a page section needing its own heading, e.g. a FAQ or reference page navigated by heading. It costs JavaScript for every behavior including exclusivity, so prefer `details`.

Place the `button` inside the heading to keep semantics, with content immediately after. Hide content with `hidden="until-found"` to keep it findable, or plain `hidden` to exclude find-in-page. `aria-controls` on the trigger is optional; screen readers gain nothing.

```html
<section class="accordion" aria-labelledby="faq-heading">
	<h2 id="faq-heading">Frequently Asked Questions</h2>
	<h3>
		<button type="button" commandfor="answer-1" command="--toggle" aria-expanded="false">How do I reset my password?</button>
	</h3>
	<div id="answer-1" hidden="until-found"><!-- Answer --></div>
</section>
```

```javascript
document.addEventListener("command", event => {
	if (event.command !== "--toggle") return;
	const content = event.target;

	content.hidden = content.hidden ? false : "until-found";
	event.source.setAttribute("aria-expanded", !content.hidden);
}, { capture: true }); // Command events do not bubble, hence capture

// Find-in-page reveals the content directly, so mirror that into the trigger
document.addEventListener("beforematch", event => {
	document.querySelector(`[commandfor="${CSS.escape(event.target.id)}"]`)?.setAttribute("aria-expanded", "true");
});
```

For exclusivity, hide other items' content and reset their triggers in both handlers, since find-in-page can open an item. See `custom-button-actions` (via `npx -y modern-web-guidance@latest retrieve "custom-button-actions"`) for custom commands and `search-hidden-content` (via `npx -y modern-web-guidance@latest retrieve "search-hidden-content"`) for `until-found`.

## Fallback strategies

### Mutually exclusive `details`

Mutually exclusive <details> elements: Newly available since 2024-09-03.
Supported by: Chrome 120 (Dec 2023), Edge 120 (Dec 2023), Firefox 130 (Sep 2024), and Safari 17.2 (Dec 2023).

Without `name` on `details`, several items stay open, still a working (non-exclusive) accordion. If exclusivity is crucial, implement a fallback, which also keeps always-open accordions working: the open item still closes when another opens:

```javascript
// Only needed where the name attribute is unsupported
if (!Object.hasOwn(HTMLDetailsElement.prototype, "name")) {
	document.addEventListener("toggle", event => {
		const details = event.target;
		if (!(details instanceof HTMLDetailsElement) || !details.open || !details.hasAttribute("name")) return;

		const name = CSS.escape(details.getAttribute("name"));
		for (const other of document.querySelectorAll(`details[name="${name}"]`)) {
			if (other !== details) other.open = false;
		}
	}, { capture: true }); // toggle does not bubble, hence capture
}
```

### Expand all and Collapse all

Invoker commands: Newly available since 2025-12-12.
Supported by: Chrome 135 (Apr 2025), Edge 135 (Apr 2025), Firefox 144 (Oct 2025), and Safari 26.2 (Dec 2025).

If your Baseline target lacks invoker commands, the button does nothing. Feature-detect with `Object.hasOwn(HTMLButtonElement.prototype, "commandForElement")` and fall back to a `click` listener with the same loop. See `custom-button-actions` (via `npx -y modern-web-guidance@latest retrieve "custom-button-actions"`).

### Open and close animation

::details-content: Newly available since 2025-09-16.
Supported by: Chrome 131 (Nov 2024), Edge 131 (Nov 2024), Firefox 143 (Sep 2025), and Safari 18.4 (Mar 2025).

interpolate-size: Limited availability.
Supported by: Chrome 129 (Sep 2024) and Edge 129 (Sep 2024).
Unsupported in: Firefox and Safari.

transition-behavior: Newly available since 2024-08-06.
Supported by: Chrome 117 (Sep 2023), Edge 117 (Sep 2023), Firefox 129 (Aug 2024), and Safari 17.4 (Mar 2024).

Progressive enhancement needs no fallback. Without `interpolate-size`, items open and close instantly. Without `transition-behavior`, content hides at collapse start and height animates empty, while opening still animates.

### Custom accordion

hidden="until-found": Limited availability.
Supported by: Chrome 102 (May 2022), Edge 102 (May 2022), and Firefox 148 (Feb 2026).
Unsupported in: Safari.

Without `until-found`, the attribute acts as plain `hidden`: content is hidden but not findable, and the accordion still works.
