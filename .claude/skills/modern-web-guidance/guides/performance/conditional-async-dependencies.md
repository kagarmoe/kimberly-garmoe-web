# Conditional Async Dependencies

Top-level `await` lets modules pause execution to await promises, like async functions. Use it to load async dependencies (polyfills or heavy secondary libraries) only when needed. Encapsulating the logic in one module prevents downstream modules from executing until the dependency is loaded and ready.

### Conditional polyfill pattern

Use top-level `await` to conditionally load any async module dependency, such as a missing-feature polyfill. Feature detection and dynamic import live in one module. Here, the `popover` polyfill loads only when absent from `HTMLElement.prototype`:

```javascript
// conditionally-load-polyfill.js

// Check if the feature is missing before doing work.
// MANDATORY: Prefer checking HTMLElement.prototype over window or document
// when checking for a global DOM attribute or property like popover.
if (!('popover' in HTMLElement.prototype)) {
  // Use top-level await to pause the execution of any module that imports this file 
  // until the polyfill finishes downloading and executing.
  await import('/path/to/popover-polyfill.js');
}

// Export a marker if needed by your application
export const polyfillLoaded = true;
```

```javascript
// main.js

// MANDATORY: Because conditionally-load-polyfill.js uses top-level await, 
// this import will block execution of main.js until the polyfill is ready.
import './conditionally-load-polyfill.js';

// Now it is safe to use the feature (e.g., showing a popover)
const myPopover = document.getElementById('my-popover');
if (myPopover) {
  myPopover.showPopover();
}
```

### Sequencing module imports and avoiding the pre-Safari 27 bug

**MANDATORY:** Import the top-level `await` module from a single entry point so it completes before downstream modules evaluate:

* **DO NOT place sibling static imports in an entry file** (e.g. `import './conditionally-load-polyfill.js'; import './app.js';`). Top-level `await` suspends only the parent module that imports it, not sibling static imports, so `./app.js` evaluates concurrently in all browsers before the polyfill loads.
* **DO NOT import the top-level `await` module from multiple sibling modules simultaneously** (e.g. both `a.js` and `b.js` statically import `./conditionally-load-polyfill.js`). [Safari 27 fixed WebKit's module loader](https://webkit.org/blog/18227/fixing-top-level-await-in-safari/) for concurrent imports per spec, but Safari 15–26.6 fails when multiple modules import a top-level `await` module simultaneously (see [MDN browser compatibility](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/await#browser_compatibility)).

Choose one pattern for your module structure:

1. **Single entry module (shown in `main.js` above):** If the entry module runs dependent initialization directly, statically import `./conditionally-load-polyfill.js` at the top and run code in its body.
2. **Bootstrapping separate application modules:** If it delegates to downstream modules (e.g. `./app.js`), chain dynamic `import()` calls with top-level `await` so `./app.js` is fetched and evaluated only after the polyfill resolves:

```javascript
// main.js

// MANDATORY: Chain dynamic imports with top-level await when bootstrapping separate
// application modules so './app.js' waits for the polyfill to finish loading.
// DO NOT use sibling static imports (`import './conditionally-load-polyfill.js'; import './app.js';`),
// which evaluate concurrently and execute './app.js' before the polyfill is ready.
await import('./conditionally-load-polyfill.js');
await import('./app.js');
```

### Fallback strategies

Baseline status for Top-level await: Newly available. It's been Baseline since 2026-09-14.
Supported by: Chrome 89 (Mar 2021), Edge 89 (Mar 2021), Firefox 89 (Jun 2021), and Safari 27 (Sep 2026).

Top-level `await` has wide support since 2021 (Chrome 89, Edge 89, Firefox 89, Safari 15), but full spec compliance arrived in [Safari 27](https://webkit.org/blog/18227/fixing-top-level-await-in-safari/) (see [MDN browser compatibility](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/await#browser_compatibility)).

* **Safari 15–26.6:** Follow the single-entry-point pattern above so sibling modules do not concurrently import the top-level `await` module; no additional fallback is needed.
* **Legacy browsers (pre-2021):** Without top-level `await`, wrap conditional `import()` orchestration in a standard `async` function or `.then()` chain.
