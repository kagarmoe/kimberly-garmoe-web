# Break Up Long Tasks

Heavy computation or long loops block the main thread, delaying event handlers and hurting Interaction to Next Paint (INP) responsiveness. Yield periodically with `scheduler.yield()`, pausing the task so the browser handles pending input and rendering first.

`scheduler.yield()` splits only one running task; it does not order separate work streams (`'user-blocking'`, `'user-visible'`, `'background'`), defer non-urgent background work before start, or abort/reprioritize queued tasks via `TaskController`. **DO NOT** replace `scheduler.postTask()` or `TaskController` with it alone when scheduling priorities; see `schedule-tasks-by-priority` (via `npx -y modern-web-guidance@latest retrieve "schedule-tasks-by-priority"`). When a `scheduler.postTask()` background task exceeds 50ms, combine both: call `await scheduler.yield()` in the `postTask()` callback; continuations inherit task priority and `TaskSignal`.

### Breaking up long tasks

Use `scheduler.yield()` in async functions to split work.

```javascript
async function processLargeArray(items) {
  // DO: Set a time-based deadline 50 milliseconds into the future. 50
  // milliseconds is the boundary for when a task becomes a long task.
  let deadline = performance.now() + 50; // 50ms budget

  for (const item of items) {
    // Process the item
    processItem(item);
    
    // MANDATORY: Yield to the main thread periodically to keep the UI
    // responsive. This can be done by checking if the deadline set earlier
    // has been exceeded. When it has been, yield, then reset the deadline
    // another 50 milliseconds into the future.
    if (performance.now() >= deadline) {
      await scheduler.yield();
      deadline = performance.now() + 50;
    }
  }
}
```

### Fallback strategies

Support for Scheduler API: Limited availability.
Supported: Chrome 129 (Sep 2024), Edge 129 (Sep 2024), Firefox 142 (Aug 2025).
Unsupported: Safari.

If your Baseline target lacks the Scheduler API, fall back to `setTimeout` so long loops yield without throwing. When combining `scheduler.yield()` with `scheduler.postTask()`, feature-detect `postTask` separately too.

#### Fallback for `scheduler.yield()`

```javascript
async function processLargeArrayWithFallback(items) {
  // DO: Set a time-based deadline 50 milliseconds into the future.
  let deadline = performance.now() + 50;

  for (const item of items) {
    processItem(item);
    
    // MANDATORY: Yield to the main thread periodically to keep the UI responsive.
    if (performance.now() >= deadline) {
      // DO: Feature detect scheduler.yield
      if ('scheduler' in window && 'yield' in window.scheduler) {
        await scheduler.yield();
      } else {
        // DO: Fallback to setTimeout for older browsers
        await new Promise(resolve => setTimeout(resolve, 0));
      }
      deadline = performance.now() + 50;
    }
  }
}
```
