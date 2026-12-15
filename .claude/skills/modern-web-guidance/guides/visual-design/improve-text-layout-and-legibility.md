# Improve Text Layout and Legibility

Text layout, especially at line and paragraph ends, affects legibility and aesthetic appeal. CSS provides several wrapping options for specific use cases.

For short text blocks like headings, use `text-wrap: balance`. This property instructs the browser to distribute text as evenly as possible across lines for a more symmetrical appearance.

The `text-wrap: pretty` property improves body text typography with a more sophisticated wrapping algorithm. It's designed to prevent "orphans" (single words on the last line of a paragraph) and create a more pleasing visual "rag" for long text blocks.

## Implementation

### 1. **Identify text elements**: 

For `text-wrap: balance`, select short text blocks like headings and table headers. Avoid elements with visible boxes like borders or backgrounds; this can create unexpected visually empty areas in the layout.

For `text-wrap: pretty`, select elements that can contain long runs of text where orphaned words (runts) or poor line breaks are most noticeable. This includes:

  - `<p>`
  - `<blockquote>`
  - `<li>`
  - Any other element potentially containing long runs of text.

#### Choosing the Right Wrapping Method

| Criteria | `text-wrap: balance` | `text-wrap: pretty` | `text-wrap: wrap` (Default) |
| :--- | :--- | :--- | :--- |
| Best For | Short blocks (Headings, Titles) | Long blocks (Paragraphs, Lists) | Performance-critical content |
| Visual Goal | Symmetrical line lengths | Avoiding orphans ("runts") | Fast, standard wrapping |
| Line Constraints | Up to 6–10 lines (algorithm limit) | Best for 3 to many lines | No limit |
| Perf Cost | High: Binary search algorithm | Medium: Look-back algorithm | Low: Standard greedy algorithm |

### 2. **Apply the chosen wrapping**: 

Apply `text-wrap: balance` to short, multi-line elements like headings (`h1`-`h6`), subheadings, or pullquotes.

```css
/* Target specific heading elements for balanced wrapping */
h1, h2, h3, h4, h5, h6 {
  /* Enables balanced line-breaking logic */
  text-wrap: balance;
}
```

Use `text-wrap: pretty` for an optimized algorithm that evaluates the last few lines of a paragraph to find the best break points.

```css
/* Apply to multi-line text blocks to prevent orphaned words */
p, blockquote, li, .pretty-text {
  /* Enables pretty line-breaking logic for body copy */
  text-wrap: pretty;
}
```

### Critical Constraints and Performance

#### text-wrap: balance

*   Line Limit: Browsers limit balanced lines for performance (typically 6 lines in Chromium and 10 lines in Firefox). If text exceeds the limit, the browser reverts to standard `wrap`. Avoid `text-wrap: balance` on blocks likely to exceed these limits.
*   Targeted Application: DO NOT apply `text-wrap: balance` globally (e.g., `* { text-wrap: balance; }`). The browser "binary search" algorithm is computationally expensive. Limit it to specific, short text elements.
*   Interaction with Width: `text-wrap: balance` doesn't change container width (`inline-size`). It affects only how text wraps *within* that width. This can leave empty space at the container end and affect layouts that rely on full-width text blocks.

#### text-wrap: pretty

*   Performance vs. Quality: MANDATORY: `text-wrap: pretty` is more computationally expensive than default `wrap` (greedy) because it evaluates multiple lines (typically the last four) to optimize break points. Avoid applying it globally to every element on pages with extreme amounts of text.
*   Best for multi-line text: `pretty` helps most in paragraphs of three or more lines. It has little or no effect on short single-line text.
*   Browser-specific behavior: Implementation details vary. Chromium-based browsers typically focus on the last four lines, while other engines may evaluate the whole paragraph.

### Fallback strategies

text-wrap: balance: Widely available since 2024-05-13.
Supported by: Chrome 114 (May 2023), Edge 114 (Jun 2023), Firefox 121 (Dec 2023), and Safari 17.5 (May 2024).

text-wrap: pretty: Limited availability.
Supported by: Chrome 117 (Sep 2023), Edge 117 (Sep 2023), and Safari 26 (Sep 2025).
Unsupported in: Firefox.

Browsers without `text-wrap: balance` or `text-wrap: pretty` ignore the property and wrap with default `wrap`. This progressive enhancement degrades to standard typography, keeping content readable everywhere with a superior experience where supported.

For critical layouts requiring refined text layout, use a JavaScript library, but note that it may be slow.
