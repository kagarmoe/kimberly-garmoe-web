# Improve next page load performance

A highly effective way to improve page load performance is to start loading the next page *before* the user visits it. Use speculative loading with the Speculation Rules API.

## How it works

Speculative loading uses JSON-based rules to tell the browser which links to prefetch or prerender, improving load performance when the user clicks them.

Rules can be a hardcoded URL list in a `urls` key (list rule), or a `where` key with href and CSS selectors to find page links (document rule).

Rules can include optional `eagerness`: `immediate`, `eager`, `moderate`, or `conservative`. `immediate` speculates immediately; the others wait for user signals: short hover, longer hover, or starting to click the page, respectively.

Combine rules with different eagerness to prefetch eagerly, then prerender on more user interaction.

## When to use it

Speculative loading especially suits static pages whose content rarely changes and that are cheaper to produce, especially cached at the edge. It works for dynamic pages too, but take care with stale content.

Speculative loading usually targets same-origin links, though advanced options allow cross-origin speculation. This guide covers the common same-origin case.

More eager speculation suits pages likely to be visited next, e.g. a headline article or the next page in a stepped process like a course.

Less eager speculation suits cases where the next action is unclear, or many page links are equally likely. Waiting for more signals (e.g. hover or starting to click) gives a head start and better UX even without full prefetch or prerender.

Prefetch is more conservative than prerender: fewer client and server resources, less user benefit. It suits initial implementation; expand to prerender later only when the developer explicitly requests it.

## How to use it

Speculation rules use JSON in a `<script type="speculationrules">` tag, in `<head>` or `<body>`, or added dynamically with JavaScript.

A `tag` can apply globally or per rule. It is included in the `Sec-Speculation-Tags` header, letting you identify speculations server-side.

### Example of a simple URL list rule for prefetching predefined URLs

```html
<script type="speculationrules">
  {
    "tag": "product-page-speculations",
    "prefetch": [
      {
        "urls": ["/product/1", "/product/2", "/product/3"]
      }
    ]
  }
</script>
```

### Example of a simple document rule for prerendering all same-origin links on a page

```html
<script type="speculationrules">
  {
    "tag": "all-links-speculations",
    "prerender": [{
      "where": { "href_matches": "/*" }
    }]
  }
</script>
```

### Example of a complex document rule for prerendering links with exclusions for interactive sites

```html
<script type="speculationrules">
  {
    "tag": "speculations-with-exclusions",
    "prerender": [{
      "where": {
        "and": [
          { "href_matches": "/*" },
          { "not": {"href_matches": "/logout"}},
          { "not": {"href_matches": "/logout/*"}},
          { "not": {"href_matches": "/wp-admin"}},
          { "not": {"href_matches": "/wp-admin/*"}},
          { "not": {"href_matches": "/*\\?*(^|&)add-to-cart=*"}},
          { "not": {"selector_matches": ".do-not-prerender"}},
          { "not": {"selector_matches": "[rel~=nofollow]"}}
        ]
      }
    }]
  }
</script>
```

### Example of a mixed rule set

This rule set prefetches all links eagerly, then prerenders them on more signals with `moderate` eagerness.

```html
<script type="speculationrules">
  {
    "prefetch": [{
      "tag": "prefetch-speculations",
      "where": { "href_matches": "/*" },
      "eagerness": "eager"
    }],
    "prerender": [{
      "tag": "prerender-speculations",
      "where": { "href_matches": "/*" },
      "eagerness": "moderate"
    }]
  }
</script>
```

## Best Practices

- **DO** use speculation rules to prefetch and prerender pages the user is likely to visit next.
- **DO** use them for static sites where content rarely changes and pages are cheaper to produce, especially edge-cached.
- **DO** take more care on dynamic pages: content changes more, may become stale, and pages cost more to produce.
- **DO** prefer document rules over list rules: more flexible, shareable across pages, and able to prefetch/prerender unknown pages.
- **DO** weigh prefetch vs prerender. Prerender costs more and can cause unintended side effects in complex apps with dynamic state, but gives better UX. Ask the developer if unsure.
- **DO** weigh `eagerness` levels. More eager gives better UX but uses more resources and can cause side effects in complex dynamic apps. Ask the developer if unsure.
- **DO NOT** overuse speculation rules, e.g. every link on the page. Browsers limit non-eager speculations (2). Use `immediate` only for very few links.
- **DO NOT** speculate URLs likely to trigger state changes, such as `/logout` or `/add-to-cart`. Exclude them explicitly when document rules may include them. A trailing wildcard does not match the bare path, so exclude both forms (e.g. `"/logout"` and `"/logout/*"`, or `"/wp-admin"` and `"/wp-admin/*"`).
- **DO NOT** use speculation rules on Single Page Applications (SPAs). They target multi-page applications (MPAs) where each navigation loads a new document. SPAs do not load a new document per navigation, so speculation rules will not work as expected.

## Browser support and fallback strategies

Support for Speculation rules: Limited availability.
Supported: Chrome 109 (Jan 2023), Edge 109 (Jan 2023).
Unsupported: Firefox, Safari.

Speculative loading is a progressive enhancement: safe, and highly recommended for performance. Browsers without support ignore the rules.
