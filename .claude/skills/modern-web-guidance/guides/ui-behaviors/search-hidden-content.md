# Search hidden content

Web interfaces often hide content to save space or improve performance. Methods like `display: none` or `visibility: hidden` hide it visually, but also make it inaccessible to screen readers and "Find in page".

To hide content visually while allowing search and deep links via URL fragments and "Scroll to Text Fragment" links, use the HTML `<details>` element or `hidden="until-found"`. The `<details>` element is simpler to implement and maintain, but some complex cases where `<details>` is insufficient need `hidden="until-found"`.

For example:

- Full control over show/hide styling.
- Do not want to support hiding content after it is shown.

## How to implement

The `<details>` element has searchable, accessible text by default and needs no special code. Prefer `<details>` over `hidden="until-found"` if possible.

If you must use `hidden="until-found"`, follow these steps:

1. **Apply attribute:** Add `hidden="until-found"` to elements containing content to hide.
2. **Synchronize UI state:** If related states depend on content visibility (e.g., updating ARIA attributes, toggling open/close CSS classes, rotating accordion icons):
   - You **MUST** add event listener for `beforematch` event.
   - Register the `beforematch` listener on the element with `hidden="until-found"`. Since it bubbles, you may use event delegation with one listener on a parent (such as a tab container) to manage multiple sections.
   - In the listener, synchronize related UI elements (such as closing other tabs or changing button state).

## Example code

**Goal:** Render hidden container where content stays invisible until user searches for word within that section.

### Using `<details>` element

```html
<details>
  <summary>Click to expand</summary>
  <p>This content is visually hidden.</p>
</details>
```

#### Mutually exclusive disclosures

For mutually exclusive regions, such as an exclusive accordion, use the native `<details>` element with a shared `name` attribute.

```html
<div class="accordion-group">
  <!-- The name attribute creates an exclusive disclosure group -->
  <details class="disclosure" name="my-accordion">
    <summary>Section 1</summary>
    <p>Section 1 content</p>
  </details>

  <details class="disclosure" name="my-accordion" open>
    <summary>Section 2</summary>
    <p>Section 2 content</p>
  </details>

  <details class="disclosure" name="my-accordion">
    <summary>Section 3</summary>
    <p>Section 3 content</p>
  </details>
</div>
```

### Using `hidden="until-found"` attribute

In the `beforematch` handler, you MUST synchronize related ARIA states, such as `aria-expanded="true"` on the controlling button. If you will not support re-hiding content, use `aria-disabled` rather than `disabled` on the trigger to prevent focus loss.

```html
<button id="reveal-btn" aria-expanded="false">Hidden content</button>
<!-- The browser automatically removes hidden="until-found" upon a search match -->
<div id="hidden-panel" class="hidden-container" hidden="until-found">
  <p>This content is visually hidden.</p>
</div>
```

```javascript
const revealBtn = document.getElementById('reveal-btn');
const hiddenPanel = document.getElementById('hidden-panel');

revealBtn.addEventListener('click', () => {
  hiddenPanel.removeAttribute('hidden');
  revealBtn.setAttribute('aria-expanded', 'true');
  revealBtn.setAttribute('aria-disabled', 'true');
});

hiddenPanel.addEventListener('beforematch', () => {
  revealBtn.setAttribute('aria-expanded', 'true');
  revealBtn.setAttribute('aria-disabled', 'true');
});
```

#### Custom mutually exclusive disclosures

With mutually exclusive disclosures, you cannot semantically convey which control relates to which content in a way screen readers announce. This may cause WCAG 1.3.2 Meaningful Order issues if announced order affects meaning.

See `accordion` (via `npx -y modern-web-guidance@latest retrieve "accordion"`) for accessible multiple-disclosure patterns.

See `tabs` (via `npx -y modern-web-guidance@latest retrieve "tabs"`) for tab patterns hiding content until specific tab is selected, keeping displayed information minimal and reducing visual noise.

## Best practices for `hidden="until-found"`

- **DO** apply borders, padding, and backgrounds to nested child wrappers, not directly to element with `hidden="until-found"`. This prevents unintended layout shifts or visual remnants while hidden.
- **DO NOT** apply `display: none`, `visibility: hidden`, or associated `display` or `visibility` CSS properties directly to elements with `hidden="until-found"`. This breaks native functionality and permanently hides content from search index.
- **DO NOT** use `hidden="until-found"` for sensitive information, internal data tokens, or irrelevant data not to expose via search.
- **DO NOT** use `hidden="until-found"` to replace "screen reader only" (.sr-only) text.

## Browser support and fallback strategies

Baseline status for <details>: Widely available. It's been Baseline since 2020-01-15.
Supported by: Chrome 12 (Jun 2011), Edge 79 (Jan 2020), Firefox 49 (Sep 2016), and Safari 6 (Jul 2012).

Browser support for hidden="until-found": Limited availability.
Supported by: Chrome 102 (May 2022), Edge 102 (May 2022), and Firefox 148 (Feb 2026).
Unsupported in: Safari.

**DO NOT** avoid `hidden="until-found"` because of missing browser support; its accessibility benefits outweigh fallback cost.

#### `hidden="until-found"` fallback

For standard UI elements like accordions or "Read more" sections, use JavaScript to feature-detect and show all content if feature is unsupported.

```javascript
if (!('onbeforematch' in HTMLElement.prototype)) {
  // Expand all hidden content for unsupported browsers
  document.querySelectorAll('[hidden="until-found"]').forEach((el) => {
    el.removeAttribute('hidden');
    // MANDATORY: also update any aria references to this element.
  });
}
```

For mutually exclusive UI (such as custom exclusive panels sharing one region), extract and display all content linearly below the main interactive area, with URL anchor fragments for direct navigation.
