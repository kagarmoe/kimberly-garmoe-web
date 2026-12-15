# Identify causes of poor INP

Poor interaction responsiveness makes a page seem slow or broken. Interaction to Next Paint (INP), based on Event Timing API, measures the worst interaction (minus outliers) as page responsiveness.

Finding unresponsive page causes is tricky: it depends on user interactions and conditions such as device capabilities and network. Diagnosis is harder than predictable scenarios like page load. Lab data covers few real scenarios, so measure slow INP in the field.

Event Timing API splits INP into three subparts: Input Delay (processing already underway when interaction occurs), Processing Duration (delays directly caused by interaction), and Presentation Delay (delays rendering the next frame). This shows whether the issue is other code, interaction JavaScript, or rendering updates, instead of assuming interaction code.

Gather more insight into JavaScript, style recalculation, and layout work delaying an interaction. A full trace with JS Self-Profiling API is heavyweight and may cause performance problems. Long Animation Frames API is a lightweight field API that finds slow JavaScript and separates style recalculation from layout costs during INP interactions:

- **Script-level forced style and layout (`forcedStyleDuration` and `forcedLayoutDuration`):** Reports synchronous style recalculations (e.g. `getComputedStyle()` after DOM mutations) and forced layouts/reflows (e.g. reading `getBoundingClientRect()` or `offsetWidth` after mutations) inside running script during **Input Delay** or **Processing Duration**.
- **Frame-level rendering style and layout (`styleDuration` and `layoutDuration`):** Reports time recalculating styles versus updating layout during frame rendering, explaining high **Presentation Delay**.

Distinguishing style recalculation from layout is critical: causes and fixes differ. High style duration means expensive CSS selectors or broad invalidation (simplify selectors or reduce rule scope). High layout duration means expensive geometry or synchronous layout thrashing (batch DOM reads before writes, simplify DOM structure, or use CSS containment).

## How to implement

Calculating INP from raw Event Timing API is complicated. Use a RUM tool or library.

`web-vitals` is an open-source Google library for Core Web Vitals including INP, INP subparts, and long animation frame data.

## Get attributions for INP interactions using web-vitals library

`web-vitals` measures Core Web Vitals and other metrics. `onINP()` identifies the slowest interaction and includes INP subparts, executed scripts, and style/layout durations from Long Animation Frames API.

```javascript
// Use the attribution build to get Long Animation Frame data
// alongside the INP metric value.
import { onINP } from 'web-vitals/attribution';

onINP((metric) => {
  const { attribution } = metric;
  const longestScript = attribution.longestScript;

  // Sum rendering-phase style and layout durations across all LoAF entries
  // intersecting the INP interaction (primarily explains presentationDelay).
  let renderStyleDuration = 0;
  let renderLayoutDuration = 0;
  for (const entry of attribution.longAnimationFrameEntries) {
    renderStyleDuration += entry.styleDuration ?? 0;
    renderLayoutDuration += entry.layoutDuration ?? 0;
  }

  // Beacon script, style, and layout attribution for the INP interaction,
  // so you can identify the root cause in production.
  navigator.sendBeacon(
    '/analytics',
    JSON.stringify({
      name: 'INP',
      value: metric.value,
      // These fields give the INP subparts:
      inputDelay: attribution.inputDelay,
      presentationDelay: attribution.presentationDelay,
      processingDuration: attribution.processingDuration,
      interactionTarget: attribution.interactionTarget,
      // These fields identify which script function was responsible
      // for the longest processing during the INP interaction.
      invokerType: longestScript?.entry?.invokerType,
      sourceURL: longestScript?.entry?.sourceURL,
      sourceFunctionName: longestScript?.entry?.sourceFunctionName,
      sourceCharPosition: longestScript?.entry?.sourceCharPosition,
      // subpart indicates which phase (input delay, processing, or
      // presentation delay) the longest script overlapped with most.
      subpart: longestScript?.subpart,
      intersectingDuration: longestScript?.intersectingDuration,
      // Synchronous style and layout work forced inside the longest script
      // (with forcedStyleAndLayoutDuration as a combined fallback):
      forcedStyleDuration: longestScript?.entry?.forcedStyleDuration,
      forcedLayoutDuration: longestScript?.entry?.forcedLayoutDuration,
      forcedStyleAndLayoutDuration: longestScript?.entry?.forcedStyleAndLayoutDuration,
      // Rendering-phase style and layout work across the interaction's frames
      // (with totalStyleAndLayoutDuration as a combined fallback):
      renderStyleDuration,
      renderLayoutDuration,
      totalStyleAndLayoutDuration: attribution.totalStyleAndLayoutDuration
    })
  );
});
```

## Best Practices

- **DO** use INP subparts first: input delay means already-running JavaScript, processing duration means event handler JavaScript, presentation delay means rendering.
- **DO** identify the biggest blocking JavaScript for extra detail, especially for input delay and processing duration.
- **DO** distinguish style recalculation (`styleDuration`, `forcedStyleDuration`) from layout (`layoutDuration`, `forcedLayoutDuration`) for high processing duration or presentation delay: high style times mean expensive CSS selectors or broad invalidations; high layout times mean DOM geometry bottlenecks or synchronous layout thrashing.
- **DO** prefer Long Animation Frames API over JS Self-Profiling API, which has higher runtime overhead.
- **DO** use `web-vitals` with no other RUM solution. It identifies the INP interaction, subparts, and executed scripts (via Long Animation Frames API).
- **DO** beacon required information to analytics service; do not only log locally.

## Browser support and fallback strategies

Baseline status for Event timing performance entries: Newly available. It's been Baseline since 2025-12-12.
Supported by: Chrome 76 (Jul 2019), Edge 79 (Jan 2020), Firefox 89 (Jun 2021), and Safari 26.2 (Dec 2025).

Event Timing API exists in most modern browsers and is required to measure INP and its subparts. Without it, INP cannot be measured.

Browser support for Long animation frames performance entries: Limited availability.
Supported by: Chrome 123 (Mar 2024) and Edge 123 (Mar 2024).
Unsupported in: Firefox and Safari.

Long Animation Frames API provides optional details. Use it without fallbacks; most opportunities it identifies apply to other browsers too.

If the Baseline target supports `long-animation-frames` but not separate style/layout properties (`styleDuration`, `layoutDuration` on `PerformanceLongAnimationFrameTiming`, or `forcedStyleDuration`, `forcedLayoutDuration` on `PerformanceScriptTiming`), use combined timings:
- Use `script.forcedStyleAndLayoutDuration` on `PerformanceScriptTiming` for synchronous forced style/layout work in scripts.
- Use `metric.attribution.totalStyleAndLayoutDuration` in `web-vitals/attribution` (or compute `(entry.paintTime || entry.startTime + entry.duration) - entry.styleAndLayoutStart` per `PerformanceLongAnimationFrameTiming` entry) for combined style/layout work.
