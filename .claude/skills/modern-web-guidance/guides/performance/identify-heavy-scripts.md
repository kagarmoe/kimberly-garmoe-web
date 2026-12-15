# Identify heavy-running JavaScript
Heavy-running JavaScript harms page load performance and interactivity. Modern web apps depend heavily on JavaScript from many sources: application code and its framework, third-party scripts like chat widgets and video players, and behind-the-scenes analytics/marketing scripts that are easy to forget. Identifying unresponsive-page root causes needs performance tracing/profiling expertise and result interpretation. Field data often differs from lab data, which replicates only small subset of real user scenarios; root causes of poor performance, especially interactions, are hard to find. Long Animation Frames API is lightweight and identifies heavy-running JavaScript in field. A heavy-running script is single long-running script/script running many times during page lifecycle.
## How to implement
Monitor long animation frames with `PerformanceObserver` interface. It emits `long-animation-frame` entry when animation frame takes longer than 50ms to render. Entry contains frame duration and scripts executed during frame. `long-animation-frame` entry has `scripts` property: Array of `PerformanceScript` objects. Each describes script executed during long frame, including its `sourceURL` and `duration`.
### Example of identifying the longest running scripts that contribute to long animation frames

```javascript
// Accumulate all script entries across the page lifecycle so no
// data is lost between observer callbacks.
const allScripts = [];

const observer = new PerformanceObserver(list => {
  // Collect all script entries across frames to find the biggest offenders.
  allScripts.push(...list.getEntries().flatMap(entry => entry.scripts));

  // Group by sourceURL so you can identify which scripts contribute
  // the most total time, even if each individual invocation is short.
  const scriptSource = [...new Set(allScripts.map(script => script.sourceURL))];
  const scriptsBySource = scriptSource.map(sourceURL => ([sourceURL,
      allScripts.filter(script => script.sourceURL === sourceURL)
  ]));
  const processedScripts = scriptsBySource.map(([sourceURL, scripts]) => ({
    sourceURL,
    count: scripts.length,
    totalDuration: scripts.reduce((subtotal, script) => subtotal + script.duration, 0)
  }));

  // Only include scripts above a certain threshold to reduce noise.
  const heavyScripts = processedScripts.filter(script => {
    return script.totalDuration > 100;
  });

  // Sort by total duration so the worst offenders appear first,
  // making it easier to prioritize optimization efforts.
  heavyScripts.sort((a, b) => b.totalDuration - a.totalDuration);

  // Log to the console for local debugging. In production, replace
  // this with a call to send the data to your analytics service.
  console.table(heavyScripts);
});

// Use buffered: true to capture any long frames that occurred before
// this observer was registered.
observer.observe({type: 'long-animation-frame', buffered: true});
```
## Best Practices
- DO prefer Long Animation Frames API over alternatives like JS Self-Profiling API, has higher runtime overhead.
- DO summarize key information; long Animation Frames API contains lot of detail.
- DO send required information to analytics service in production.
## Browser support and fallback strategies
Long animation frames performance entries: Limited availability. Support: Chrome 123 (Mar 2024) and Edge 123 (Mar 2024). No support: Firefox and Safari.. Browsers without Long Animation Frames API ignore it, so it's safe without fallbacks. Usually, performance opportunities it identifies apply to other browsers.