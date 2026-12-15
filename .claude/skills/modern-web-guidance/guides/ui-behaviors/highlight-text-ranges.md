# Highlight Text Ranges
CSS Custom Highlight API styles arbitrary text ranges without changing DOM. It lets search-result highlighting, syntax coloring, collaborative editing cursors, and spelling/grammar error markers without extra wrapper elements/`innerHTML` manipulation.
## Core implementation
To highlight ranges: Collect target text nodes, create `Range` and `Highlight` objects, register them in `HighlightRegistry`, then style with `::highlight()`.
### 1. Collect text nodes and create ranges
Use `TreeWalker` to collect target element's text nodes; create `Range` objects at character offsets to highlight.
```javascript
const article = document.querySelector("article");

// MANDATORY: Use TreeWalker to collect text nodes — do not manipulate innerHTML.
const treeWalker = document.createTreeWalker(article, NodeFilter.SHOW_TEXT);
const allTextNodes = [];
let currentNode = treeWalker.nextNode();
while (currentNode) {
  allTextNodes.push(currentNode);
  currentNode = treeWalker.nextNode();
}

// MANDATORY: Set range start/end on text nodes, not element nodes.
const range = new Range();
range.setStart(textNode, matchStartIndex);
range.setEnd(textNode, matchEndIndex);
```
Cache text-node list; rebuild only when DOM content changes, because walking tree is expensive.
### 2. Create a Highlight from the ranges
Group one or more `Range` objects into one `Highlight`. Ranges with same style belong in one highlight.
```javascript
const searchHighlight = new Highlight(...matchingRanges);
```
### 3. Register the highlight in the registry
Register each `Highlight` under custom name in `CSS.highlights`, `Map`-like `HighlightRegistry`.
```javascript
// MANDATORY: Clear previous highlights before registering new ones
// to avoid stale ranges persisting on the page.
CSS.highlights.clear();

CSS.highlights.set("search-results", searchHighlight);
```
When highlights overlap, `priority` controls stacking order; higher priority paints on top.
```javascript
const primary = new Highlight(...primaryRanges);
primary.priority = 1;

const secondary = new Highlight(...secondaryRanges);
secondary.priority = 0; // painted first (behind primary)

CSS.highlights.set("primary", primary);
CSS.highlights.set("secondary", secondary);
```
### 4. Style with `::highlight()`
Style each registered highlight by name with CSS `::highlight()` pseudo-element.
```css
::highlight(search-results) {
  background-color: #0000FF;
  color: white;
}
```
Inside `::highlight()`, only limited set of CSS properties works: `color`, `background-color`, `text-decoration` and longhands, `text-shadow`, `-webkit-text-stroke-color`, `-webkit-text-fill-color`, `-webkit-text-stroke-width`. Properties like `background-image`, `font-size`, `padding` are ignored.
## Accessibility
AVOID: using custom highlights instead of semantic HTML. Custom highlights are purely presentational, not exposed to accessibility tree. For semantically relevant highlighted text (e.g. user-selected passage)/meaningful highlights (e.g. indicating heading element/ARIA attribute in HTML tutorial), use `<mark>` instead. Reserve custom highlights for transient visual-only effects like search results, syntax coloring where nearby indicators convey meaning (e.g. "+" sign before added text). Ensure highlight background/text contrast meets WCAG 2.2 Success Criterion 1.4.3 Contrast (Minimum) (Level AA): at least 4.5:1 for text under 18 point/14 point bold; at least 3:1 for text above 18 point/14 point bold. Ensure highlight background vs adjacent colors contrast is at least 3:1 to meet WCAG 2.2 Success Criterion 1.4.11 Non-text Content (Level AA). Contrast may be below 3:1 if highlighted text has another visual indicator (e.g. `text-decoration: underline;`/subtle `text-shadow`) showing highlight. Highlights must not rely solely on color. If highlight indicates error, pair it with another indicator like `text-decoration: wavy underline`, adjacent text label, icon.
## Fallback strategies
Baseline for Custom highlights: Newly available since 2026-03-24. Support: Chrome 105 (Sep 2022), Edge 105 (Sep 2022), Firefox 149 (Mar 2026), and Safari 17.2 (Dec 2023). For browsers without CSS Custom Highlight API, give functional base experience: Text stays legible without visual highlight. Detect support before with API:
```javascript
if (CSS.highlights) {
  // CSS Custom Highlight API is supported.
} else {
  // Fallback: wrap matches in <mark> elements.
}
```
If highlight is critical, fall back to wrapping matched text in `<mark>` elements. This modifies DOM; preserve event listeners and avoid breaking document structure.
```javascript
if (!CSS.highlights) {
  // Walk text nodes and wrap matches in <mark>, preserving structure.
  const walker = document.createTreeWalker(article, NodeFilter.SHOW_TEXT);
  const nodes = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n);

  const term = searchTerm.toLowerCase();
  for (const textNode of nodes) {
    const text = textNode.textContent;
    let pos = text.toLowerCase().indexOf(term);
    if (pos === -1) continue;

    const frag = document.createDocumentFragment();
    let last = 0;
    while (pos !== -1) {
      frag.append(text.slice(last, pos));
      const mark = document.createElement("mark");
      // textContent assignment avoids HTML injection.
      mark.textContent = text.slice(pos, pos + term.length);
      frag.append(mark);
      last = pos + term.length;
      pos = text.toLowerCase().indexOf(term, last);
    }
    frag.append(text.slice(last));
    textNode.replaceWith(frag);
  }
}
```
