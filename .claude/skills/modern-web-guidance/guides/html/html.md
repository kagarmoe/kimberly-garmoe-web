# HTML

## Table of Contents

1. Fundamental Semantics and Validation
2. Content Grouping and Attribution
3. Resource Prioritization and Performance
4. Native Overlays: Dialogs and Popovers
5. Disclosures: Details and Summary
6. Focus Boundaries and Visibility
7. HTML APIs and Forms Grouping
8. Native Media Elements
9. Dynamic Styles and Interactivity

## 1. Fundamental Semantics and Validation

### Guidelines

- **DO** use standard HTML5 doctype `<!DOCTYPE html>` to prevent quirky rendering modes.
- **DO** set `lang` on `<html>` to primary language, and on elements using another language. This aids screen reader pronunciation, translation tools, and locale-sensitive features (e.g. CSS `hyphens`).
- **DO** use `<meta name="viewport">` with `content` set to `"width=device-width, initial-scale=1.0"` for responsiveness.
- **DO** use one `<h1>` per page/view for main topic. Modal dialogs may also use one `<h1>`.
- **DO** keep sequential, non-skipping heading hierarchy (`<h2>` to `<h3>`, not `<h2>` to `<h4>`).
- **DO** use semantic landmarks (`<header>`, `<nav>`, `<main>`, `<aside>`, `<footer>`) for regional navigation in assistive technologies.
- **DO** use `<search>` to enclose search and filtering mechanisms (removes need for `role="search"`).
- **DO** use `<button>` for triggered actions (JS, modals, forms) and `<a>` only for URL navigation. Set `type="button"` on non-submit form buttons to prevent unintended submission.
- **DO** use `<ul>`, `<ol>`, and `<dl>` for list content.
- **DO** give all interactive elements, such as links and buttons, accessible names.
- Ensure interactive elements have a role matching their interaction, implicitly or via `role`. Same-page/view triggers need `button` role; redirects need `link` role.
- **DO** hide decorative SVGs from assistive technology with `aria-hidden="true"`. For decorative `<img>`, include empty `alt` (e.g. `alt=""`).
- **DO** give informative SVGs (logos, data visualizations, icon buttons) an accessible name. For complex visuals, add a text alternative conveying the same information.

- **DON'T** use generic `<div>` or `<span>` when semantic elements exist, e.g. for interactive elements, headings, or reusable self-contained content.
- **DON'T** use boolean attributes with redundant values (e.g., use `disabled`, not `disabled="disabled"`).
- **DON'T** use generic elements with added ARIA roles or states when native elements have built-in semantics and behavior.
- **DON'T** change native semantics of elements with ARIA unless critical requirement.
- **DON'T** use `role="presentation"` or `aria-hidden="true"` on focusable elements or their parents and ancestors.
- **DON'T** disable page zooming.
- **DON'T** use more than one `banner`, `main`, or `contentinfo` landmark per page

### Code Example

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Dashboard | Platform</title>
</head>
<body>
  <header>
    <nav>
      <ul>
        <li><a href="#">About</a></li>
        <li><a href="#">Contact</a></li>
      </ul>
    </nav>
  </header>
  <main>
     <h1>Analytics</h1>
    <search>
      <form action="/filter" method="GET">
        <label for="search-input">Scan items:</label>
        <input type="search" id="search-input" name="q">
        <button type="submit">Search</button>
      </form>
    </search>
    <article>
      <h2>First post</h2>
    </article>
  </main>
  <footer>
    Platform - Policies and legal information
  </footer>
</body>
</html>
```

## 2. Content Grouping and Attribution

### Guidelines

- **DO** use `<blockquote>` for extended quotations from another source, and `cite` for machine-readable URL of that source.
- **DO** use `<figure>` to group self-contained content (images, code, quotes) referenced from main flow that could move to appendix or sidebar without changing meaning.
- **DO** use `<figcaption>` as first or last child of `<figure>` for human-readable caption or attribution.
- **DO** use `<cite>` inside caption or attribution to identify **title** of a work (e.g., book or website name), not author name.
- **DO** use `<code>` for short computer code fragments (e.g., variable names, file paths, inline snippets).
- **DO** wrap `<code>` in `<pre>` for code blocks to preserve whitespace and line breaks.
- **DO** add `tabindex="0"` to scrollable `<pre>` so keyboard users can reach the code.
- **DO** add `role="region"` to scrollable `<pre>`, with an accessible name via `aria-labelledby` (referencing the ID of the titling element) or `aria-label`.

- **DON'T** use `<blockquote>` for purely visual indentation of non-quoted text.
- **DON'T** use `<figure>` for every image; use it only when caption is required or content is distinct, referenced unit.
- **DON'T** use `<pre>` without `<code>` for code blocks; `<pre>` alone preserves formatting but does not convey computer language.

### Code Example

```html
<!-- Quote with attribution using Figure -->
<figure>
  <blockquote cite="https://html.spec.whatwg.org/">
    <p>The figure element represents some flow content, optionally with a caption, that is self-contained and is typically referenced as a single unit from the main flow of the document.</p>
  </blockquote>
  <figcaption>
    Definition of the &lt;figure&gt; element from the <cite>HTML Living Standard</cite>
  </figcaption>
</figure>

<!-- Image with caption -->
<figure>
  <img 
    src="architecture-diagram.webp" 
    alt="Diagram showing the flow between Client, API Gateway, and Microservices"
    width="800"
    height="450"
    loading="lazy"
  >
  <figcaption>Figure 1: High-level system architecture overview.</figcaption>
</figure>

<!-- Code block with accessibility and language hint -->
<figure>
  <figcaption id="code-block-caption">Example configuration:</figcaption>
  <pre role="region" aria-labelledby="code-block-caption" tabindex="0"><code class="language-json">
{
  "name": "gemini-cli",
  "version": "1.0.0",
  "private": true
}
  </code></pre>
</figure>

<!-- Inline code -->
<p>To initialize the project, run the <code>npm install</code> command.</p>
```

## 3. Resource Prioritization and Performance

### Guidelines

- **DO** use `fetchpriority="high"` on the Largest Contentful Paint (LCP) element (e.g., hero image) to raise its network priority.
- **DO** use `<link rel="preload" as="image">` with `fetchpriority="high"` for LCP background images in CSS.
- **DO** apply `loading="lazy"` to off-screen images and iframes to defer bandwidth.
- **DO** specify `width` and `height` on all `<img>` tags to preserve aspect ratio and prevent Layout Shifts (CLS).
- **DO** use `srcset` on `<img>` for multiple versions of same image at different sizes.
- **DO** use `<picture>` with fallback `<img>` for finer control, such as switching formats, sizes, and cropping by device size.

- **DON'T** apply `loading="lazy"` to above-the-fold or hero images. This delays LCP.
- **DON'T** overuse `fetchpriority="high"`; prioritization is zero-sum. Use `fetchpriority="low"` to demote non-critical trackers or later carousel items.

### Code Example

```html
<!-- High-priority hero image with responsive sizes -->
<img 
  src="hero-large.webp" 
  srcset="hero-small.webp 480w, hero-medium.webp 800w, hero-large.webp 1200w"
  sizes="(max-width: 600px) 100vw, (max-width: 1200px) 80vw, 70vw"
  alt="Main product view" 
  fetchpriority="high" 
  width="1200" 
  height="600"
>

<!-- Art direction and format switching with <picture> -->
<picture>
  <!-- Mobile Art Direction: Different aspect ratio (square) and format (AVIF) -->
  <source 
    media="(max-width: 600px)" 
    srcset="hero-mobile.avif 1x, hero-mobile-2x.avif 2x" 
    type="image/avif"
    width="600" 
    height="600"
  >
  <source 
    media="(max-width: 600px)" 
    srcset="hero-mobile.webp 1x, hero-mobile-2x.webp 2x"
    width="600" 
    height="600"
  >
  
  <!-- Desktop: Modern format for primary layout -->
  <source srcset="hero-desktop.avif" type="image/avif">

  <!-- Fallback img defines the default aspect ratio (2:1) -->
  <img 
    src="hero-desktop.webp" 
    alt="Platform dashboard overview" 
    width="1200" 
    height="600"
    loading="lazy"
  >
</picture>

<!-- Low-priority decorative footer image -->
<img 
  src="footer-art.png" 
  alt="" 
  loading="lazy" 
  width="200" 
  height="100"
>
```

## 4. Native Overlays: Dialogs and Popovers

### Guidelines

See `declarative-dialog-popover-control` (via `npx -y modern-web-guidance@latest retrieve "declarative-dialog-popover-control"`) for cross-browser Popover API fallbacks.
- **DO** use `<dialog>` for modal overlays (requires JS `.showModal()`) to trap focus, dim backgrounds, and dismiss via `Esc`. Use `closedby="any"` for native "light-dismiss" (backdrop click) without custom JS.
- **DO** provide a visible close control on modal overlays so voice control users can dismiss them.
- **DO** use Popover API (`popover` attribute) for non-modal UI (menus, tooltips) needing no focus trap.
- **DO** use `::backdrop` to style modal backgrounds.
- **DO** use `<form method="dialog">` to dismiss dialogs without JS handlers. A button with `formmethod="dialog"` yields its value to dialog `.returnValue`.

- **DON'T** use `show()` for modals where keyboard traps are expected (use `showModal()`).
- **DON'T** call `showModal()` on elements with `popover` (mutually exclusive programmatic states). However, `<dialog popover="auto">` validly combines dialog semantics with light-dismiss mechanics.

### Code Example

```html
<!-- Popover (No JS required for toggle) -->
<button popovertarget="help-menu">Info</button>
<div id="help-menu" popover="auto">
  <p>Standard help text.</p>
</div>

<!-- Modal Dialog with Form-based closing -->
<button id="show-dialog">Open dialog</button>
<dialog id="fav-modal">
  <!-- method="dialog" closes the dialog natively and sets the returnValue -->
  <form method="dialog">
    <p>Confirm action?</p>
    <button value="cancel">Cancel</button>
    <button value="confirm">Confirm</button>
  </form>
</dialog>

<script>
  const dialog = document.getElementById("fav-modal");
  const openModal = document.getElementById("show-dialog");
  
  // Show modal dialog
  openModal.addEventListener('click', () => dialog.showModal());
  
  // Listen for the 'close' event to retrieve the user's choice (returnValue)
  dialog.addEventListener('close', () => {
    console.log(dialog.returnValue); // "confirm" or "cancel"
  });
</script>
```

### Native UI Overlay & Disclosure Matrix

| Feature | Modality | Focus | Dismiss Mechanism | Use Case |
| :--- | :--- | :--- | :--- | :--- |
| **`<dialog>`** | Modal / Non-modal | Automatic trap (Modal) | Esc / Form / `closedby` | Critical Actions, Settings |
| **`[popover]`** | Non-modal | Standard Tab flow | Light-dismiss (Click outside) | Menus, Tooltips, Toasts |
| **`<details>`** | Inline Disclosure | Standard Tab flow | Toggle summary | Accordions, FAQs |

**Heuristic Rule**: Use `<dialog>` for interruptions requiring user action, `popover` for transient info, and `<details>` for inline content expansion.

## 5. Disclosures: Details and Summary

### Guidelines

- **DO** use `<details>` and `<summary>` for native disclosure pattern without JS.
- **DO** use `<details>` and `<summary>` for native accordions without JS. For exclusive accordions, use `name` on `<details>`, wrapped in `<section>` with accessible name via `aria-labelledby` (referencing the naming element `id`) or `aria-label`
- **DO** place `<summary>` as *first* child of `<details>`.
- If headings must appear in `<summary>`, consider whether they are essential for structure. If so, use a robust disclosure where the trigger wraps the heading (e.g. `<h2><button type="button" aria-expanded="false" aria-controls="significant-section-content">Significant section</button></h2>`), preserving heading semantics and announcing button state.
- **DO** use `details[open]` to style expanded states.
- **DO** use `details::details-content` to style contents of `<details>`.

- **DON'T** nest other interactive elements (links, buttons) directly inside `<summary>` text; it may break expected focus behavior and screen reader announcements.
- **DON'T** hide triangles via `list-style: none` without explicit directional cues (via `::before`/`::after`).
- **DON'T** use `title` for tooltips; keyboard users cannot access it. Use accessible tooltips keyboard users can trigger and screen readers announce consistently.
- **DON'T** provide text alternatives for custom state indicator icons (made with `<img>` or `<svg>`); `<summary>` communicates state, and a text alternative duplicates it

### Code Example

```html
<!-- Exclusive Accordion Set -->
<section aria-label="Frequently asked questions">
  <details name="faq">
    <summary>Item 1</summary>
    <p>Contents...</p>
  </details>
  <details name="faq">
    <summary>Item 2</summary>
    <p>Contents...</p>
  </details>
</section>
```

## 6. Focus Boundaries and Visibility

### Guidelines

- **DO** use global `inert` attribute for entire hidden sections (off-screen menus, background while custom modal open) to remove them from tab flows and accessibility trees.
- **DO** pair `[inert]` with CSS (`opacity: 0.5`) to show inactivity visually.
- **DO** rely on natural DOM order for sequential navigation.
- **DO** ensure focused elements are not obscured (e.g., focus moves into modal dialogs and stays there, not behind them).
- **DO** maintain focus when focused element is hidden or removed: move it to logical adjacent element or return it to trigger control.
- **DO** move focus to start of newly injected content added in direct response to a user action shifting the workflow there (e.g., opening a dialog or new view), not for background updates or live regions.

- **DON'T** use positive `tabindex` (e.g., `1`, `2`). Use `0` for tab flow, or `-1` for JS focus.
- **DON'T** alter focus flow with CSS (`flex-flow: row-reverse`, `order`) without matching DOM structure.
- **DON'T** use `node.focus({ preventScroll: true })` without usability validation; it can hide focused element off-screen.

### Code Example

```html
<!-- De-tabbing a background app shell while custom drawer is open -->
<main id="app-shell" inert>
  <a href="/">Dashboard</a>
</main>
<aside id="drawer">
  <button>Close</button>
</aside>
```

```css
[inert], [inert] * {
  opacity: 0.5;
  cursor: default;
  user-select: none;
}
```

## 7. HTML APIs and Forms Grouping

### Guidelines

See `forms` (via `npx -y modern-web-guidance@latest retrieve "forms"`) for details on modern web forms.

- **DO** use `form="form-id"` to decouple inputs from physical `<form>` tree.
- **DO** use `<datalist>` with `<input list="id">` for lightweight suggestions (note: visually unstylable, screen-reader quirks).
- **DO** use `autocomplete` with appropriate value on inputs requesting personal information (combined name: `autocomplete="name"`; given name: `autocomplete="given-name"`; family name: `autocomplete="family-name"`).
- **DO** distinguish `autocomplete="current-password"` (sign-in) from `autocomplete="new-password"` (registration / password change) so password managers offer right action.
- **DO** match `autocomplete` tokens with `inputmode` and `type` (`type="email"` + `inputmode="email"` + `autocomplete="email"`). They control keyboard, validation, and autofill, and reinforce each other.

- **DON'T** use `autocomplete="off"` on credential, address, payment, or contact fields; browsers and password managers ignore it there. Use a specific token (`autocomplete="email"`, `"street-address"`, `"cc-number"`, etc.).
- **DON'T** use `autocomplete="off"` except for highly sensitive tracking tokens (violates password manager overrides). Use standard inputs `type="email"`, `type="tel"`.

### Code Example

```html
<form>
  <fieldset>
    <legend>Address Information</legend>
    <label for="city">City:</label>
    <input type="text" id="city" list="cities" autocomplete="address-level2">
    <datalist id="cities">
      <option value="New York">
      <option value="London">
    </datalist>
  </fieldset>
</form>
```

## 8. Native Media Elements

### Guidelines

- **DO** set `width` and `height` to prevent layout shifts (CLS) on `<video>` elements.
- **DO** provide `poster` image fallback for videos.
- **DO** include subtitles and captions with `<track>`.
- **DO** make background videos `muted`, give full playback control, and use `role="none"` or `aria-hidden="true"`. Omit `controls` so video is not focusable.

- **DON'T** rely on JS for basic video controls when native `controls` is sufficient.
- **DON'T** apply `role="none"` or `aria-hidden="true"` to focusable elements (such as embedded interactive `<iframe>` components). Hiding from assistive technology while leaving sequential keyboard access violates accessibility heuristics. The background video exception applies only because omitting `controls` makes `<video>` non-focusable.
- **DON'T** autoplay audio on page open unless there is an accessible stop/pause control or volume control independent of OS volume, per WCAG 1.4.2 Audio Control, Level A.

### Code Example

```html
<video 
  controls 
  width="800" 
  height="450" 
  poster="poster.webp"
>
  <source src="intro.webm" type="video/webm">
  <source src="intro.mp4" type="video/mp4">
  <track src="caps.vtt" kind="captions" srclang="en" label="English">
</video>
```

## 9. Dynamic Styles and Interactivity

### Guidelines

- **DO** use `style` to pass state to CSS via **Custom Properties**, keeping visual logic in CSS while JavaScript provides raw data.
- **DO** make information available to screen reader users through text alternatives, accessible names, roles, and programmatic state

- **DON'T** use inline styles for static design (colors, padding, margins) that belong in stylesheet.
- **DON'T** use inline event handlers (e.g., `onclick`). Trigger actions with `addEventListener()`.
- **DON'T** convey state, interaction, or information using color alone.

### Code Example

```html
<body>
  <!-- Progress with style-driven color data -->
  <label for="upload-progress">Upload status:</label>
  <progress id="upload-progress" class="loading-bar" value="0" max="100" style="--brand-hue: 200;"></progress>

  <script>
    const updateProgress = (percent, hue) => {
      const bar = document.querySelector('.loading-bar');
      bar.value = percent;
      
      // Update dynamic style variable 
      if (hue) bar.style.setProperty('--brand-hue', hue);
    };

    // Example: Move to 85% and shift color to green (120)
    setTimeout(() => updateProgress(85, 120), 1000);
  </script>
</body>
```
```css
.loading-bar {
  accent-color: hsl(var(--brand-hue, 200) 80% 50%);
  transition: accent-color 0.3s ease;
}
```
