# Build a Scrollspy Navigation

A scrollspy navigation highlights the link for the section in the viewport, showing users where they are in a long document as they scroll.

This pattern is common in two scenarios:
- **Single-page websites**: Primary navigation links to sections of one page instead of separate URLs.
- **Long-form content**: A table of contents or sidebar navigation tracks progress through an article, guide, or documentation.

## How to implement

Traditionally, scrollspy needed JavaScript and `IntersectionObserver`. Modern CSS provides a native way with `scroll-target-group` and `:target-current`.

1.  **Ensure Navigation Links use Fragment Identifiers**: Use anchor links (`<a>`) pointing to sections on the same page via fragment identifiers (e.g., `<a href="#section-1">`) matching content section `id` values.
2.  **Enable Scroll Target Grouping**: Apply `scroll-target-group: auto` to the navigation link container. The browser then treats links as markers tracking their targets.
3.  **Style the Active Link**: Use `:target-current` on navigation links to style links whose target section is visible in the scroll container.
4.  **Semantic State**: Use a script to update `aria-current="true"` on the active link when scrolling stops, communicating state to assistive technologies.

## Example code

This example highlights the active link in a fixed navigation menu as the user scrolls sections.

```css

/* MANDATORY: The container of markers must have scroll-target-group: auto */
nav {
  /* Enables automatic tracking of fragment links */
  scroll-target-group: auto;
}
/* MANDATORY: Use :target-current to style the link whose target is in view. */
nav a:target-current {
  color: var(--accent, #007bff);
  border-bottom-color: var(--accent, #007bff);
}
```

```html
<nav>
  <a href="#intro">Introduction</a>
  <a href="#features">Features</a>
  <a href="#pricing">Pricing</a>
</nav>

<main>
  <!-- MANDATORY: Each section must have a unique ID matching a link fragment in the <nav> and tabindex="-1" so it can receive focus. -->
  <section id="intro" tabindex="-1">
    <h2>Introduction</h2>
    <!-- content -->
  </section>
  <section id="features" tabindex="-1">
    <h2>Features</h2>
    <!-- content -->
  </section>
  <section id="pricing" tabindex="-1">
    <h2>Pricing</h2>
    <!-- content -->
  </section>
</main>

<script type="module">
  if (CSS.supports('scroll-target-group: auto')) {
    const syncAriaCurrent = () => {
      const currentLink = document.querySelector('nav a:target-current');
      document.querySelectorAll('nav a').forEach(link => {
        link.setAttribute('aria-current', link === currentLink ? 'true' : 'false');
      });
    };
    // Update the aria on initial page load. Ensure the DOM content is loaded, either by using `<script type="module">` or an event listener for `DOMContentLoaded`.
    syncAriaCurrent();
    // Update the aria after scroll ends
    document.addEventListener('scrollend', syncAriaCurrent);
  }
</script>
```

## Accessibility considerations

Give the target element `tabindex="-1"` so people can navigate the scrollable region after selecting an anchor. The element can then receive focus, letting keyboard users scroll the container or navigate from that content.

```html
<li><a href="#section-2">Section 2</a></li>
…
<!-- Adding a tabindex="-1" attribute to the section target will mean that it can receive focus after being navigated to -->
<section id="section-2" tabindex="-1">
  <h2>Section 2</h2>
</section>
```

For consistent operability across browsers and assistive technology, make the scrollable container focusable with `tabindex="0"` if it is not `<body>`. Give it an accessible name describing the content and an appropriate role (e.g. `role="region"`) if it has no implicit role (elements like `<main>` do).

## Best Practices

- **DO** use `scroll-target-group: auto` on a dedicated navigation-link container so the browser knows which links to track.
- **DO** give targets unique `id` attributes matching link `href` attributes.
- **DO** provide enough vertical space for sections. `scroll-target-group` identifies the visible target most clearly when sections are large enough that only one or two are visible at once.
- **MANDATORY**: Mirror visual state with `aria-current`; `:target-current` handles visuals but screen readers do not see it.
- **AVOID** relying only on color for active state. Add other cues (font weight, underline, indicator dot) or ensure sufficient contrast between colors for users with color vision deficiencies.

## Fallback strategies

Support for scroll-target-group: Limited availability.
Supported: Chrome 140 (Sep 2025), Edge 140 (Sep 2025).
Unsupported: Firefox, Safari.

For browsers lacking `scroll-target-group`, use an `IntersectionObserver` fallback.

```html
<script>
  // Feature detection for scroll-target-group
  const supportsScrollTargetGroup = CSS.supports('scroll-target-group: auto');

  if (!supportsScrollTargetGroup) {
    const navLinks = document.querySelectorAll('nav a');
    const sections = document.querySelectorAll('main section');

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const id = entry.target.getAttribute('id');
          navLinks.forEach(link => {
            const isActive = link.getAttribute('href') === `#${id}`;
            // Use the escaped colon class for consistent styling
            link.classList.toggle('target-current', isActive);
            link.setAttribute('aria-current', isActive);
          });
        }
      });
    }, { rootMargin: '-50% 0px -50% 0px', threshold: 0 });

    sections.forEach(section => observer.observe(section));
  }
</script>

<style>
  /* Fallback style if :target-current is not supported.
     Use :is() to combine the native pseudo-class with a fallback class for older browsers. DO NOT use `nav a:target-current, nav a.target-current, as the unrecognized pseudoselector invalidates the entire rule in older browsers. */
  nav a:is(:target-current, .target-current) {
    color: var(--accent, #007bff);
    border-bottom-color: var(--accent, #007bff);
    font-weight: bold;
  }
</style>
```
