# Accessibility Coding Guidelines

This guide gives AI coding agents actionable DOs and DON'Ts for accessible web applications for all users, including assistive technology users.

- **Accessibility is minimum, not ceiling.** Standard conformance is floor. Aim for genuine usability.
- **Patterns are use-case specific.** No checklist replaces real testing, including with disabled users, to confirm accessibility in context.

Contents:

- [1. Content Navigability and Structure](#1-content-navigability-and-structure)
  - [Landmarks](#landmarks)
  - [Headings](#headings)
  - [Lists](#lists)
  - [Tables](#tables)
  - [Skip links](#skip-links)
  - [Code example: good use of landmarks, headings, lists, tables, and a skip link](#code-example-good-use-of-landmarks-headings-lists-tables-and-a-skip-link)
- [2. Semantic HTML and ARIA](#2-semantic-html-and-aria)
  - [Prefer native HTML](#prefer-native-html)
  - [ARIA roles and states](#aria-roles-and-states)
- [3. Accessible Names and Descriptions](#3-accessible-names-and-descriptions)
  - [Naming mechanisms](#naming-mechanisms)
  - [Choosing the name](#choosing-the-name)
  - [Descriptions](#descriptions)
  - [Code Example: Visually Hidden Utility](#code-example-visually-hidden-utility)
- [4. Document Metadata and Language](#4-document-metadata-and-language)
  - [Language](#language)
  - [Titles](#titles)
  - [Iframes](#iframes)
  - [Code Example: using the `<title>` and `<iframe>` elements](#code-example-using-the-title-and-iframe-elements)
- [5. Keyboard and Focus Management](#5-keyboard-and-focus-management)
  - [Tab order and focusability](#tab-order-and-focusability)
  - [Keyboard handlers](#keyboard-handlers)
  - [Focus indicators](#focus-indicators)
  - [Target sizes](#target-sizes)
- [6. Alternate Text and Media](#6-alternate-text-and-media)
  - [Images](#images)
  - [Inline SVGs](#inline-svgs)
  - [Complex images and charts](#complex-images-and-charts)
  - [Audio and video](#audio-and-video)
  - [CSS generated content](#css-generated-content)
  - [Content Visibility Decision Matrix](#content-visibility-decision-matrix)
- [7. Forms and Input Controls](#7-forms-and-input-controls)
  - [Labels and hints](#labels-and-hints)
  - [Input assistance and validation](#input-assistance-and-validation)
- [8. Live Regions](#8-live-regions)
  - [Live Region Urgency Table](#live-region-urgency-table)
  - [When to announce](#when-to-announce-live-regions)
  - [Managing announcements](#managing-announcements)
- [9. Color](#9-color)
- [10. Typography](#10-typography)
- [11. Motion and Preferences](#11-motion-and-preferences)
- [12. Modals and Native Dialogs](#12-modals-and-native-dialogs)
  - [Native `<dialog>`](#native-dialog)
  - [Custom overlays](#custom-overlays)
- [13. Testing Validations](#13-testing-validations)
  - [Automated checks](#automated-checks)
  - [Manual testing](#manual-testing)

## 1. Content Navigability and Structure

### Landmarks

- Wrap page parts in `<header>`, `<nav>`, `<main>`, `<aside>`, and `<footer>` so assistive-tech users can jump between regions. (1.3.6 Identify Purpose (Level AAA))
- Use `<header>` for introductory content, `<nav>` for site-wide or in-page navigation links, `<main>` for page main content, `<aside>` for tangentially related content, and `<footer>` for related-content information e.g. author, copyright, and links to related documents. (1.3.1 Info and Relationships (Level A))
- Use one `<main>` per page; avoid multiple `<main>` elements. (1.3.1 Info and Relationships (Level A))
- With multiple `<nav>` elements, give each distinguishable `aria-label`, e.g. `<nav aria-label="Primary">`, `<nav aria-label="Secondary">`. (Best practice)
- Avoid overusing landmarks; too many dilute value. Avoid labeling `<section>` (it becomes `region` landmark). Use `region` only as last resort. (Best practice)

### Headings

- Use `<h1>`–`<h6>` sequentially for navigable screen reader outline. (1.3.1 Info and Relationships (Level A))
- **Mandatory - Don't use "fake" headings:** Never use `<div>` or `<span>` instead of `<h1>`–`<h6>`. (1.3.1 Info and Relationships (Level A))
- If sub-heading is visually less important than its parent, give it lower heading level. (1.3.1 Info and Relationships (Level A))
- Use one `<h1>` per page for main heading. Multiple `<h1>` elements make main heading hard to identify. (Best Practice)
  - **Caveat:** Modal dialog marked up with `<dialog>`, `role="dialog"`, or `role="alertdialog"` may use `<h1>` for its main heading; dialog is separate window from page.
- Don't skip heading levels, e.g. `<h1>` → `<h4>`; it breaks logical hierarchy. (Best Practice)
- Avoid headings inside `<summary>`. Some browsers expose this element as button, removing roles from its children, including headings. If heading must trigger disclosure, use accordion or ARIA disclosure where heading wraps button, not `<details>` and `<summary>`. (Best Practice)

### Lists

- Use lists for repeated, contiguous content. `<ul>`/`<ol>` give assistive tech item count up front and let users skip list. (1.3.1 Info and Relationships (Level A))
- Use `<ul>` for unordered lists where order is **not** important (e.g. related products), and `<ol>` for ordered lists where order **is** important (e.g. instructions). (1.3.1 Info and Relationships (Level A))
- Don't mark up separate paragraphs as lists; screen readers announce list information, adding confusing redundancy. (1.3.1 Info and Relationships (Level A))
- Don't use lists for checkboxes and radio buttons. Correct markup already announces checkbox/radio button counts and focused item's position in set; extra list markup duplicates this. (1.3.1 Info and Relationships (Level A))

### Tables

- Use `<table>` for table, `<caption>` for title and accessible name/description, `<tr>` for rows, and `<th>` and `<td>` for header and data cells respectively. (1.3.1 Info and Relationships (Level A))
- Use `scope` on `<th>` to indicate row header (`<th scope="row">`) or column header (`<th scope="col">`). (1.3.1 Info and Relationships (Level A))
- **Mandatory - Don't use tables for layout:** Screen readers announce redundant layout information, confusing users, and tabular markup affects reading and keyboard focus order. Use CSS Grid/Flexbox for visual layout. (1.3.1 Info and Relationships (Level A))
- Spanned rows/columns, nested tables, and expandable/collapsible rows can look right and meet WCAG criterion, but can disorient users and hinder screen reader navigation. Split overly-complex tables into smaller, easier tables. (Best Practice)

### Skip links

- Provide skip links before repeated content e.g. navigational site headers or long/infinite lists so keyboard users can bypass it. (2.4.1 Bypass Blocks (Level A))
  - **Caveat:** Screen magnifiers sometimes don't follow focus when skip link target is not normally focusable.
    Workaround: make target programmatically focusable but outside tab order with `tabindex="-1"`.
    If target contains focusable elements, clicking within it always sets **sequential focus navigation start point** to target, not between focusable elements.
    To satisfy both expectations, make first meaningful element in target skip link target with `tabindex="-1"`, e.g. heading (`<h1 id="content" tabindex="-1">`).
    Content before element, including other relevant content in section, is skipped, creating usability gaps for other assistive tech users.
- Skip links are unnecessary where pages share only Home link. (Best Practice)
- One skip link, or two for primary and secondary common navigation links, usually suffices per page. Unnecessary links add <kbd>Tab</kbd> stops, frustrating keyboard-only users. (Best Practice)

```html
<!-- Good: Skip to main content -->
<a href="#content" class="skip-link">Skip to main content</a>
<main id="content">...</main>
```

### Code Example: good use of landmarks, headings, lists, tables, and a skip link

```html
<!-- Good: Semantic landmarks, heading hierarchy, skip link -->
<header>
  <a href="#platform-dashboard" class="skip-link visually-hidden">Skip to content</a>
  <nav aria-label="Primary">
    <ul>
      <li><a href="/">Home</a></li>
    </ul>
  </nav>
</header>
<main>
  <h1 id="platform-dashboard" tabindex="-1">Platform Dashboard</h1>
  <section>
    <h2>User Statistics</h2>
    <table>
      <caption>Monthly active users</caption>
      <thead>
        <tr>
          <th scope="col">Month</th>
          <th scope="col">Users</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>January</td>
          <td>12,000</td>
        </tr>
      </tbody>
    </table>
    <h3>Notes</h3>
    <ul>
      <li>Results do not include users without active subscriptions</li>
      <li>Results are accurate as of 31 December 2025</li>
    </ul>
  </section>
</main>
```

## 2. Semantic HTML and ARIA

### Prefer native HTML

- Prefer HTML elements and attributes to ARIA. Avoid `<div role="button">` or `<a role="button">`; use `<button>`. Native elements and attributes have correct role and behavior by default, including keyboard support. `<button>` implies `role="button"`, `required` implies `aria-required`, and no extra JavaScript is needed. (Best Practice)
  - **Caveat:** ARIA is required when HTML lacks feature, e.g. no HTML element builds tabbed navigation widget, but ARIA has suitable roles and states.
- Don't add redundant ARIA roles or properties. Avoid `<ul role="list">`, `<nav role="navigation">`, and `<input required aria-required="true">`. (Best Practice)
  - **Caveat:** Safari removes list semantics from `<ul>`/`<ol>` outside `<nav>` with `list-style: none` or `display: flex`/`grid`. Then `role="list"` restores them.
- Don't apply interactive ARIA roles to structural elements. Use `<li><span role="button">Button in a list</span></li>`, not `<li role="button">Button in a list</li>`, to keep list semantics. (4.1.2 Name, Role, Value (Level A))
  - **Caveat:** ARIA roles on structural elements with similar semantics are acceptable, e.g. tree view: `<ul role="tree"><li role="treeitem">…</li>…</ul>`.

### ARIA roles and states

- Match ARIA role to actual behavior. `role="tab"` must behave like tab, including keyboard interactions. Many ARIA patterns need JavaScript, not CSS alone. (4.1.2 Name, Role, Value (Level A))
- Use `aria-expanded` and `aria-pressed` for custom control toggle states. (4.1.2 Name, Role, Value (Level A))
- Choose `disabled` vs `aria-disabled` deliberately. `disabled` removes element from focus order entirely (`tabindex="0"` will not restore it), often wrong for toolbar buttons or links. `aria-disabled="true"` keeps it focusable so users can reach it and learn it is disabled. Because it only communicates state to assistive technologies, prevent activation (pointer clicks and keyboard triggers) in JavaScript. (4.1.2 Name, Role, Value (Level A))
- **Mandatory - Don't hide interactive elements from screen readers:** Never apply `aria-hidden="true"` to focusable interactive elements or their parents. (4.1.2 Name, Role, Value (Level A))
- **Mandatory - Don't suppress interactive element roles:** `role="presentation"` or `role="none"` on interactive element strips its semantics. Assistive technologies still expose and announce it, but without its role and state, causing confusion and unexpected behavior. (4.1.2 Name, Role, Value (Level A))
- Don't assume custom elements lack ARIA. Custom elements can attach ARIA via `ElementInternals`, which some automated tools can't see. Missing `role`/`aria-*` attributes don't prove no semantics. Check browser's accessibility-tree inspector. (Best Practice)

## 3. Accessible Names and Descriptions

Every interactive element and some landmarks need accessible name; many benefit from description. Names are short and identify element; descriptions add context.

### Naming mechanisms

- Prefer native naming: `<label>` for form controls, `<caption>` for `<table>`, `<legend>` for `<fieldset>`, `<figcaption>` for `<figure>`. (Best Practice)
- Associate `<label>` with its control explicitly via `for`/`id`. This labels control from `<label>` contents and enlarges target area for activating label _or_ control to move focus, which other labeling e.g. `aria-labelledby` does not universally support. Some assistive technologies, especially voice recognition, require `for`/`id` even with equivalent approach e.g. nesting `<input>` in `<label>`. (4.1.2 Name, Role, Value (Level A))
- Prefer `aria-labelledby` over `aria-label` when visible label exists. It avoids duplication, improves maintainability, and translates better. (Best Practice)
- Don't use `title` as naming mechanism. Its value shows only on mouse hover and can't be displayed or accessed by keyboard in any browser. (Best Practice)
  - **Caveat:** `<iframe>` is exception; `title` is standard way to name it.
- Don't use `placeholder` as naming mechanism. Its value shows initially inside `<input>` or `<textarea>` but disappears when typing, leaving no visual cue for field. Placeholder contrast against its background is very low in most browsers and hard to perceive. (3.3.2 Labels or Instructions (Level A))
- Don't put `aria-label`/`aria-labelledby` on elements should not be named, e.g. plain `<div>`, `<span>`, and other role-less custom elements. These attributes name elements with explicit or implicit widget (e.g. button, link, tab), landmark, image, or iframe roles. (1.3.1 Info and Relationships (Level A))
  - **Caveat:** Custom elements may have implicit role via `ElementInternals`, so missing `role` attribute is not conclusive.

### Choosing the name

- If multiple links target same page, give each same accessible name, typically matching its visible link text. For `profile.html`, use "My Profile" **or** "Profile" for all links, not both variants. (Best Practice)
- Disambiguate visually identical controls with different actions by accessible name. Page may have multiple "Edit" buttons for different actions (edit name, password, address). Surrounding content may make this visually obvious, but screen reader users may hear only "Edit, button". Techniques: (4.1.2 Name, Role, Value (Level A))
  - **Use visually hidden text:** Text in the DOM but hidden with CSS, e.g. `<button>Edit <span class="visually-hidden">first name</span></button>`. See the [code example: visually hidden utility](#code-example-visually-hidden-utility) for CSS.
  - **Apply `aria-label` to control:** Include visible text and important context, e.g. `<button aria-label="Edit name">Edit</button>`, `<button aria-label="Edit address">Edit</button>`, etc.
  - **Use `aria-labelledby` or `aria-describedby` to associate related content:** Chaining IDs in `aria-labelledby` appends related text to accessible name (e.g. `<p id="firstName">First name</p> <button id="editFirstName" aria-labelledby="editFirstName firstName">Edit</button>`). `aria-describedby` supplies context as accessible description (`<p id="firstName">First name</p> <button aria-describedby="firstName">Edit</button>`).
- Include control's visible text in its accessible name. Visible label text must appear exactly in accessible name; extra information may appear before or after it, but visible text must not differ. Link showing "Read more" may be named "Read more about [subject]" because visible text is unchanged. It can't be "Read some more about [subject]", because "some" appears between "Read" and "more" and is not in visible text. (2.5.3 Label in Name (Level A))
- Don't reuse accessible name across controls with different effects in same view; disambiguate each name. (4.1.2 Name, Role, Value (Level A))
  - **Caveat:** Two "Close" buttons in separate dialog boxes are fine because only one dialog is reachable at time. Multiple "Edit" buttons with different effects in same dialog are not.
- Don't reuse accessible name across links with different `href` targets. Avoid `<a href="annualreport2025.html">Annual Report</a>` and `<a href="annualreport2026.html">Annual Report</a>`. Use `<a href="annualreport2025.html">Annual Report 2025</a>` and `<a href="annualreport2026.html">Annual Report 2026</a>` (or equivalent disambiguation).
- Don't pack descriptions, error messages, or instructions into label; verbose labels confuse and frustrate screen reader users. Use `aria-describedby` to associate extra content programmatically. E.g.: `<label for="yourComments">Your comments</label><p id="yourCommentsWarning">Please do not include any personal information in this field.</p><textarea id="yourComments" aria-describedby="yourCommentsWarning"></textarea>`. Screen readers announce label, then control type, then extra information user can skip if aware. (Best Practice)
- Don't repeat state information already in ARIA in label, including `aria-expanded`, `aria-checked`, `aria-selected`, `aria-pressed`, and similar attributes. Repeating creates redundancy and ambiguity. (Best Practice)
- Don't include role name in label; it duplicates. E.g., screen readers read `<nav aria-label="Primary navigation">` as "Primary navigation, navigation". (Best Practice)

### Descriptions

- Identify instructions, error messages, and other important control-related information as description. Examples: (1.3.1 Info and Relationships (Level A))
  - Password requirements when creating account
  - Error message for field in previously submitted form
  - Extra instructions, e.g. "You must agree to terms and conditions before can submit form"
- Make description available to assistive technologies when related element receives focus. Use one approach: (1.3.1 Info and Relationships (Level A))
  - If visible on page, associate it with `aria-describedby`.
  - If not visible and only for screen reader users (visible description is inappropriate or useless), apply `aria-description` with appropriate description.
- Avoid descriptions for every element. If primary label already gives enough information (e.g. "First name"), extra description is likely redundant. (Best Practice)
  - **Caveat:** Exceptions are inline error messages associated with controls (e.g. below or above text fields) and secondary labels should announce when element receives focus.
- Avoid description info already provided by element attributes. Description "This is required field" for `<input>` with `required` causes duplicate announcements. (Best Practice)
  - **Caveat:** `aria-invalid="true"` is exception. Many screen readers announce "invalid" on `<input>` with this attribute `true`, indicating error but not what it is. Then description (human-readable error message) is required. Apply and set this attribute to true only when error message is present.
- Avoid interactive elements in `aria-describedby` target unless its content reads sensibly as description on its own. E.g.: (Best Practice)
  - Acceptable: full text makes sense when announced: `<p id="description">I understand the <a href="tandc.html">terms and conditions</a>.</p>`
  - Not appropriate: description announces "Please don't include personal information in this field. Learn more.", where "Learn more" is out of context: `<p id="description">Please don't include personal information in this field. <a href="…">Learn more</a></p>`. Include only plain text in referenced description: `<p><span id="description">Please don't include personal information in this field.</span> <a href="…">Learn more</a></p>`.

### Code Example: Visually Hidden Utility

`.visually-hidden` utility gives text to screen readers without rendering it visually. Common uses: skip links, extra context on icon-only buttons, supplementary labels.

```css
/* Hides content visually but keeps it in the accessibility tree.
   :focus-within / :active opt elements out — useful for skip links and
   any focusable content wrapped in this class. */
.visually-hidden:where(:not(:focus-within, :active)) {
  position: absolute !important;
  clip-path: inset(50%) !important;
  overflow: hidden !important;
  width: 1px !important;
  height: 1px !important;
  margin: -1px !important;
  padding: 0 !important;
  border: 0 !important;
  white-space: nowrap !important;
}
```

When hidden content is focusable (skip links, focus-receiving wrappers), `:focus-within`/`:active` makes it visible. Style visible state per situation. E.g., skip link to main content usually uses fixed positioning at viewport top-left so page does not shift.

## 4. Document Metadata and Language

### Language

- Always set `lang` on `<html>` to primary human language of content, e.g. `<html lang="en">`. (3.1.1 Language of Page (Level A))
- On language change, apply `lang` to parent/container for affected content, set to language's shortcode. E.g. `<p>In Germany, you may be greeted by someone saying <span lang="de">Guten Morgen</span>.</p>`. (3.1.2 Language of Parts (Level AA))
- Don't set `lang` to mismatched value; screen readers and text-to-speech software then announce content unintelligibly. (3.1.1 Language of Page (Level A), 3.1.2 Language of Parts (Level AA))

### Titles

- Include `<title>` in `<head>` on all pages, including pages embedded with `<iframe>`. (2.4.2 Page Titled (Level A))
- Give each page unambiguous title reflecting its purpose or content. (2.4.2 Page Titled (Level A))
- Front-load `<title>` with unique content, e.g. `<title>Page Topic | Site Name</title>`. (Best Practice)
- Update SPA titles during transitions. If `<title>Contact Us</title>` shows contact form, update to `<title>Thank you for contacting us!</title>` after successful submission. (2.4.2 Page Titled (Level A))
- Never use empty `<title></title>`, however short or inconsequential page. Titles distinguish browser tabs and screen readers typically announce them on page open. (2.4.2 Page Titled (Level A))
- Avoid reusing or ambiguous titles; such pages are indistinguishable without reviewing content. (2.4.2 Page Titled (Level A))

### Iframes

- Give `<iframe>` elements `title` unambiguously describes their contents. (4.1.2 Name, Role, Value (Level A))
- Don't disable iframe scrolling with deprecated `scrolling="no"` or `overflow: hidden` on iframes. Users who zoom or enlarge text need to scroll to overflowing content. (1.4.4 Resize Text (Level AA), 1.4.10 Reflow (Level AA))

### Code Example: using the `<title>` and `<iframe>` elements

```html
<!-- Good: Distinct title and language declaration -->
<html lang="en">
<head>
  <title>Analytics Reports | Guidance Platform</title>
</head>
<body>
  <p>The motto is <span lang="la">"Carpe diem"</span>.</p>
  <iframe title="Interactive Sales Chart" src="/chart"></iframe>
</body>
</html>
```

## 5. Keyboard and Focus Management

### Tab order and focusability

- Focus order must follow appropriate sequence. (2.4.3 Focus Order (Level A))
  - **Caveat:** In left-to-right languages, logical order is top-to-bottom and left-to-right. In right-to-left languages, it is top-to-bottom and right-to-left.
- Apply `tabindex="0"` only to elements needing focus have interactive role but are not focusable by default, e.g. `<span role="button" tabindex="0">Print</span>`. (2.4.3 Focus Order (Level A))
- When dialog opens, move focus to it immediately, restrict focus to its contents, and on dismissal return focus to original trigger. (2.4.3 Focus Order (Level A))
- Don't apply `tabindex="0"` to interactive elements already focusable by default: native `<button>`, `<a>` (only with `href`), and `<input>`. (2.4.3 Focus Order (Level A))
- Don't apply `tabindex="0"` to static, non-interactive, or hidden elements. Only elements perform action when activated belong in tab order; hidden elements must not be focusable. (2.4.3 Focus Order (Level A))
- **Mandatory - Don't use positive `tabindex` values:** Never apply `tabindex="1"` or any value > 0; it imposes tab order unrelated to intended or expected order. (2.4.3 Focus Order (Level A))

### Keyboard handlers

- For button-like custom controls, handle <kbd>Enter</kbd> on `keydown` and <kbd>Space</kbd> on `keyup`, matching native `<button>` (<kbd>Enter</kbd> repeats, <kbd>Space</kbd> triggers on release). (2.1.1 Keyboard (Level A))
- Don't attach keyboard handlers to native interactive elements. Native `<button>`, `<input>`, and `<a>` (with `href`) already support <kbd>Enter</kbd> and, except `<a>`, <kbd>Space</kbd>; extra handlers are redundant. (Best Practice)
  - **Caveat:** If `<a>` becomes button via `role="button"`, `keyup` handler is still required for <kbd>Space</kbd> to match native `<button>`.

#### Code Example: Keyboard handlers

```javascript
// Good: Keyboard handlers for complex custom widgets (e.g., Tree items, tabs).
// NOTE: This pattern applies ONLY to non-standard UI where no native HTML tag exists.
// Always prioritize native <button> or <input> elements for standard interactions.
// Elements MUST have the appropriate ARIA role (e.g., role="treeitem" or role="tab").
customWidget.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    toggleWidgetState();
  }
  if (e.key === ' ') {
    e.preventDefault(); // Prevent page scrolling on Spacebar keydown
  }
});

customWidget.addEventListener('keyup', (e) => {
  if (e.key === ' ') {
    toggleWidgetState();
  }
});

function toggleWidgetState() {
  // E.g., Manage toggle/expanded states for custom controls
  const isExpanded = customWidget.getAttribute('aria-expanded') === 'true';
  customWidget.setAttribute('aria-expanded', !isExpanded);
}
```

### Focus indicators

- Always style `:focus-visible` explicitly, not `:focus`, for custom focus indicators. (Best Practice)
- Prefer native focus indicators. Leave focus indication to browser unless custom styling is needed for contrast or design. (Best Practice)
- **Mandatory - Don't disable native focus indicators without replacement:** With `outline: none;` to suppress native indicator, provide equivalent custom indicator with at least `3:1` contrast against adjacent content. (2.4.7 Focus Visible (Level AA), 1.4.11 Non-text Contrast (Level AA))
- Prefer `outline` for focus rings. If relying on `box-shadow`, provide `outline`-based fallback for High Contrast Mode with `forced-colors` media query. (Best Practice)
- Pair custom focus outlines with `outline-offset` to visually separate ring from element. (Best Practice)

#### Code Example: Custom focus indication

```css
/* Good: High contrast focus border */
:where(a:any-link, button):focus-visible {
  outline: 3px solid #ff0055;
  outline-offset: 3px;
}
```

### Target sizes

- Size interactive elements to at least 24x24 CSS pixels. Use `min-block-size` / `min-inline-size` or padding, not `width` / `height`, so content grows target but does not shrink it. (2.5.8 Target Size (Minimum) (Level AA))
  - **Caveat:** Interactive elements _may_ be smaller than 24x24 CSS pixels _if_, when 24 CSS pixel diameter circle is centered on each element's bounding box, circles don't intersect nearby targets or circles for other targets smaller than 24x24 CSS pixels.
- Bump targets on coarse pointers: `@media (pointer: coarse) { … }`. (2.5.8 Target Size (Minimum) (Level AA))
- Don't use `touch-action: none;` for custom gestures; it disables page scrolling through element. Scope to needed axis: `pan-y` for horizontal swipes (page still scrolls vertically), `pan-x` for vertical swipes. Reserve `none` for elements where no native touch behavior makes sense, e.g. drawing canvas. (2.1.1 Keyboard (Level A))

## 6. Alternate Text and Media

### Images

- **Mandatory - Apply `alt` to all `<img>` elements:** Browsers replace image with this value for screen reader users. (1.1.1 Non-text Content (Level A))
- Describe purpose, e.g. "Search", not "Magnifying glass". (1.1.1 Non-text Content (Level A))
- Apply `alt=""` to decorative visuals so screen readers don't announce them. (1.1.1 Non-text Content (Level A))
- Avoid clichéd prefixes e.g. "Image of…" and "Picture of…". (Best Practice)
- Don't use underscores in filenames; use dashes if filename may be announced as fallback. (Best Practice)

#### Code Example: Providing a text description for `<img>` elements

```html
<!-- Decorative -->
<img src="divider.png" alt="">

<!-- Informative (Functional) -->
<a href="/search">
  <img src="glass.png" alt="Search the platform">
</a>
```

### Inline SVGs

- Apply `role="img"` to non-decorative `<svg>` elements to expose them globally as images. (4.1.2 Name, Role, Value (Level A))
- Provide text description for non-decorative SVGs with one technique: (1.1.1 Non-text Content (Level A))
  - Nested `<title>` child in `<svg>` with text description. **or**
  - `aria-label` on `<svg>` with appropriate text description.
- Hide decorative SVGs from assistive technologies: apply `aria-hidden="true"` to decorative `<svg>` elements so screen readers don't announce them. (1.1.1 Non-text Content (Level A))

#### Code Example: Providing a text description for non-decorative SVGs using the `<title>` element

```html
<!-- Inline non-decorative SVG: example that uses the <title> element -->
<svg role="img" viewBox="0 0 24 24">
  <title>Home</title>
  <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/>
</svg>
```

#### Code Example: Providing a text description for non-decorative SVGs using the `aria-label` attribute

```html
<!-- Inline non-decorative SVG: example that uses the aria-label attribute -->
<svg role="img" viewBox="0 0 24 24" aria-label="Home">
  <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/>
</svg>
```

#### Code Example: Identifying decorative SVGs

```html
<!-- Inline Decorative SVG (hide from assistive technologies) -->
<svg aria-hidden="true" viewBox="0 0 24 24">
  <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/>
</svg>
```

### Complex images and charts

- Provide long descriptions for complex images with `<figure>`/`<figcaption>` or `aria-describedby` for charts and infographics. (1.1.1 Non-text Content (Level A))
- Provide semantic data tables as accessible alternatives for charts and complex visualizations. (1.1.1 Non-text Content (Level A))

#### Code Example: Complex graph with figcaption

```html
<!-- Complex graph with figcaption -->
<figure>
  <img src="chart.png" alt="Sales growth graph 2024.">
  <figcaption>Sales grew 20% in Q3 due to new platform launch.</figcaption>
</figure>
```

### Audio and video

- **Mandatory - Provide transcript for audio-only and combined video & audio content:** Transcripts must be verbatim and include all dialogue plus text descriptions of important non-speech sounds e.g. sound effects. (1.2.1 Audio-only and Video-only (Prerecorded) (Level A), 1.2.3 Audio Description or Media Alternative (Prerecorded) (Level AA))
- **Mandatory - Provide text description or audio track for video-only content:** Examples: text instructions for product animation, or separate audio track describing video action. (1.2.1 Audio-only and Video-only (Prerecorded) (Level A))
- **Mandatory - Provide synchronous captions for videos:** Supply WebVTT captions for audio in video content. Captions must be verbatim and synchronous, covering all dialogue and meaningful non-speech content e.g. sound effects and other soundtrack information (e.g. "Ominous music plays"). (1.2.2 Captions (Prerecorded) (Level A))
  - **Caveat:** Captions are not required if video is decorative alternative for text already present and clearly identified as such.
- Provide audio description for videos: add audio track augmenting on-screen visuals. Convey scene information not described or spoken in main track during existing dialogue pauses. (1.2.3 Audio Description or Media Alternative (Prerecorded) (Level A), 1.2.5 Audio Description (Prerecorded) (Level AA))

#### Code Example: Video and audio content with captions and transcript

```html
<!-- Video with Captions tracks -->
<video controls>
  <source src="intro.mp4" type="video/mp4">
  <track src="caps.vtt" kind="captions" srclang="en" label="English">
</video>

<!-- Audio with expandable transcript details -->
<audio controls src="podcast.mp3" aria-details="podcast-transcript"></audio>
<details id="podcast-transcript">
  <summary>View Transcript</summary>
  <div class="transcript-content">
    Welcome to the show...
  </div>
</details>
```

### CSS generated content

- For CSS generated content, use `content` alternative text argument (e.g. `content: url(icon.svg) / "Save";`) and keep meaningful text in DOM. See `accessible-generated-content` (via `npx -y modern-web-guidance@latest retrieve "accessible-generated-content"`) for details. (1.1.1 Non-text Content (Level A))

### Content Visibility Decision Matrix

| Intent | Visual | Screen Reader | Focusable | Structural Pattern |
| :--- | :--- | :--- | :--- | :--- |
| **Visible to all** | Yes | Yes | Yes | Standard rendering |
| **Screen Reader only** | No | Yes | Yes (if interactive) | Visually hidden utility (e.g. `.visually-hidden`) |
| **Visual only** | Yes | No | No | `aria-hidden="true"` |
| **Hidden for all** | No | No | No | `hidden` attribute / `display: none` |

**Heuristic Rule:** If element can receive keyboard focus, it must not be hidden via `aria-hidden="true"`.

**Note:** Use screen-reader-only content only as last resort. Important content should be visible to everyone.

## 7. Forms and Input Controls

### Labels and hints

- **Mandatory - Provide label for all form controls:** Don't use selected input or value as label. (3.3.2 Labels or Instructions (Level A))
- Link `<label for="id">` to `<input id="id">`. (1.3.1 Info and Relationships (Level A))
- Placeholders are not persistent labels. Use them only for brief hints, e.g. example of appropriate input. (3.3.2 Labels or Instructions (Level A))
- Link hints to inputs via `aria-describedby`, placing hint above input so autocomplete popovers don't cover it during editing. (1.3.1 Info and Relationships (Level A))

#### Code Example: A labeled form control with a hint for passwords

```html
<!-- Good: Semantic forms with hints for passwords -->
<form>
  <label for="pwd">Password:</label>
  <span id="pwd-hint">Must contain at least 8 characters.</span>
  <input id="pwd" type="password" aria-describedby="pwd-hint" autocomplete="current-password" required>
</form>
```

### Input assistance and validation

- **Mandatory - Use `autocomplete`:** Apply it to `<input>`, `<textarea>`, and `<select>` explicitly collect personal information about user, with correct value (e.g. `"email"` or `"given-name"`). (1.3.5 Identify Input Purpose (Level AA))
- Use `required` (or `aria-required="true"` only when `required` is not applicable) to signal mandatory inputs. (4.1.2 Name, Role, Value (Level A))
- Don't auto-submit forms or jump pages on focus change events alone. (3.2.1 On Focus (Level A), 3.2.2 On Input (Level A))

## 8. Live Regions

Live regions let assistive tech announce content updates not tied to navigation or focus changes. They are easy to misuse: too many, or noisy regions, become screen reader spam.

### Live Region Urgency Table

| Urgency | Visual Analogue | `aria-live` Value | Behavioral Impact | Example |
| :--- | :--- | :--- | :--- | :--- |
| **Critical** | Modal / Alert | `assertive` (or `role="alert"`) | Interrupts immediately, clears speech queue | Session timeout, API failure |
| **Standard**| Toast / Banner | `polite` | Announces at next graceful break | Search results, "Saved" status |
| **Passive**  | Silent text | `off` | Only if user navigates to it | Live character count |

**Heuristic Rule:** Use `assertive` only for critical, time-sensitive updates requiring immediate attention or preventing safe continuation (e.g. data loss, session timeouts, network drops).

### When to announce live regions

- Announce dynamic errors with `aria-live` or shift focus to error lists. (4.1.3 Status Messages (Level AA))
- Don't use live regions for interstitial states like "Loading…" or "Updating…" unless meaningfully informative; they usually add noise. Use `<progress>` or ARIA `progressbar` instead. (Best Practice)

```html
<!-- Session Timeout Warning with controls -->
<div role="alert" class="timeout-warning">
  Your session will expire in 2 minutes.
  <button type="button" onclick="extendSession()">Extend Session</button>
</div>
```

### Managing announcements

- Use one `polite` region and one `assertive` region per page (with any needed `aria-atomic` setting) for non-visible announcements. This keeps announcements consistent and maintainable. Many frameworks ship announcer abstraction; use it. (Best Practice)
- Debounce frequently-changing regions (e.g. combobox result count while typing) so updates don't spam users. (Best Practice)
- When user types or focus is managed, add small delay before announcing to prevent overlap with other speech. (Best Practice)
- Don't add live-region updates to inert DOM. When dialogs open or sections become `inert`, queued or debounced messages go unannounced or announce from unreachable DOM. Coordinate updates with dialog/inert state changes. (4.1.3 Status Messages (Level AA))

## 9. Color

See `color` (via `npx -y modern-web-guidance@latest retrieve "color"`) for accessible color (contrast requirements, light and dark color schemes, Forced Colors Mode, etc).

## 10. Typography

See `typography` (via `npx -y modern-web-guidance@latest retrieve "typography"`) for readable typography.

## 11. Motion and Preferences

See `motion` (via `npx -y modern-web-guidance@latest retrieve "motion"`).

## 12. Modals and Native Dialogs

Native browser modal dialogs avoid focus traps, managing outside content accessibility, top placement, and dimming background content. These are error-prone and need heavy JavaScript event tracking.

### Native `<dialog>`

- Use native `<dialog>` element, opened with `.showModal()` for modal state. Then browser makes outside content inert: hidden from accessibility tree and neither interactive nor focusable. (1.3.2 Meaningful Sequence (Level A), 2.4.3 Focus Order (Level A), 4.1.2 Name, Role, Value (Level A))
  - **Note:** Navigation to browser chrome is still possible with `<dialog>`.
- Don't implement focus traps for native modal dialogs; inert outside content ensures only dialog content receives focus. (Best Practice)

#### Code Example: HTML & JavaScript: Native `<dialog>` with standard close events

```html
<!-- Dialog opens natively with showModal() and locks focus -->
<button id="open-btn">Open Dialog</button>

<dialog id="accessible-modal" aria-labelledby="title-id">
  <h2 id="title-id">Account Settings</h2>
  <p>Update your details here.</p>
  <button onclick="this.closest('dialog').close()">Close Dialog</button>
</dialog>

<script>
  document.getElementById('open-btn').addEventListener('click', () => {
    document.getElementById('accessible-modal').showModal();
  });
</script>
```

### Custom overlays

- Use `inert` for custom overlays when `<dialog>` can't be used (e.g. some non-modal overlays, framework constraints, or layouts where `<dialog>` top-layer/positioning conflicts with design). Apply `inert` to outside content so keyboard, pointer, and assistive technology can't interact with it. Structure elements so custom overlay is not descendant of `inert` element. (1.3.2 Meaningful Sequence (Level A), 2.4.3 Focus Order (Level A))
- Apply `role="dialog"` to overlay container to expose it as dialog box to assistive technologies. (4.1.2 Name, Role, Value (Level A))
- Move keyboard and screen reader focus to overlay container so users can start navigating its contents. Don't leave focus in outside content. (1.3.2 Meaningful Sequence (Level A), 2.4.3 Focus Order (Level A))

## 13. Testing Validations

### Automated checks

- Run automated checks via axe-core or Lighthouse audits to catch missing alt text or low contrast (e.g. via Lighthouse in Chrome DevTools MCP).
- 100% score does not guarantee real usability.

### Manual testing

- Validate sequential navigation with keyboard alone. Using only <kbd>Tab</kbd> / <kbd>Shift</kbd> + <kbd>Tab</kbd>, arrow keys, <kbd>Enter</kbd>, <kbd>Space</kbd>, and <kbd>Esc</kbd>, confirm every interactive element is reachable, operable, and never traps focus.
- Test screen readers with calibrated browsers: standard bindings e.g. JAWS with Chrome, NVDA with Firefox, Narrator with Edge, VoiceOver with Safari on macOS and iOS, TalkBack with Chrome for Android.
