# Optimize script priority

Browsers assign default script priorities by document position and attributes like `async` or `defer`. `fetchpriority` gives explicit control: critical scripts load first; non-essential scripts stay out of way.

## How to implement

1. Identify critical scripts: Find scripts essential for core page functionality or initial user interaction.
2. Elevate critical async scripts: For critical `async` or `defer` scripts, add `fetchpriority="high"` to prioritize them during discovery.
3. Deprioritize non-essential scripts: For scripts not needed immediately (e.g., analytics, ads, below-the-fold widgets), add `fetchpriority="low"` and give them `async`, `defer`, or `module` to avoid blocking.
4. Sequence parser-blocking scripts: Use `fetchpriority="low"` on parser-blocking scripts at body end to stop them contending for bandwidth with critical resources.

## Example code

```html
<!-- Elevate the priority of the critical app logic -->
<script src="/js/app.js" async fetchpriority="high"></script>

<!-- Deprioritize non-essential tracking scripts -->
<script src="/js/tracker.js" async fetchpriority="low"></script>

<!-- Deprioritize late-body scripts to favor critical images or CSS -->
<script src="/js/legacy-widgets.js" fetchpriority="low"></script>
```

## Best Practices

- MANDATORY: Use `fetchpriority="high"` on at most 1-2 critical scripts to avoid network contention and diluted priority boost.
- DO use `fetchpriority="high"` only for `async` scripts known critical for Interaction to Next Paint (INP).
- DO deprioritize scripts not needed for initial user experience with `fetchpriority="low"`.
- DO NOT use `fetchpriority` on every script tag; use it only to correct browser default heuristic when known sub-optimal.
- DO NOT use deprecated `importance`; `fetchpriority` replaces it.

## Fallback strategy

Baseline status for Fetch priority: Newly available. It's been Baseline since 2024-10-29.
Supported by: Chrome 103 (Jun 2022), Edge 103 (Jun 2022), Firefox 132 (Oct 2024), and Safari 17.2 (Dec 2023).

`fetchpriority` is progressive enhancement. Unsupported browsers ignore it and use internal scheduling logic without error. Basic usage needs no feature detection or fallback logic.
