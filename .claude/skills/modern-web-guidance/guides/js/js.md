# JavaScript
Web primitives cover deep cloning, non-mutating transforms, async coordination, query parsing, binary text encoding, and DOM mutation. Replace legacy workarounds (`JSON.parse(JSON.stringify(...))`, `[...arr].sort()`, `.reduce()` buckets, manual `AbortController` timers, `innerHTML = ''` loops) to prevent corruption, prototype pollution, stack overflow, parser overhead.
## Table of Contents
- [Use-Case Guide Matrix](#use-case-guide-matrix)
1. [Immutable Data, Deep Cloning, and Grouping](#1-immutable-data-deep-cloning-and-grouping)
- [Deep Cloning with `structuredClone()`](#deep-cloning-with-structuredclone)
- [Non-Mutating Array Copies and Reverse Search](#non-mutating-array-copies-and-reverse-search)
- [Grouping Iterable Collections (`Object.groupBy()` and `Map.groupBy()`)](#grouping-iterable-collections-objectgroupby-and-mapgroupby)
2. [Asynchronous Coordination, Cancellation, and Error Chaining](#2-asynchronous-coordination-cancellation-and-error-chaining)
- [Externalized Promise Settlement (`Promise.withResolvers()`)](#externalized-promise-settlement-promisewithresolvers)
- [Declarative Timeout and Composite Cancellation (`AbortSignal.timeout()` and `AbortSignal.any()`)](#declarative-timeout-and-composite-cancellation-abortsignaltimeout-and-abortsignalany)
- [Chaining Error Causes with Error Cause Options](#chaining-error-causes-with-error-cause-options)
3. [URL Query Manipulation and Binary Text Encoding](#3-url-query-manipulation-and-binary-text-encoding)
- [Parsing and Constructing Query Strings (`URLSearchParams`)](#parsing-and-constructing-query-strings-urlsearchparams)
- [Binary UTF-8 Text Decoding and Encoding (`TextDecoder` and `TextEncoder`)](#binary-utf-8-text-decoding-and-encoding-textdecoder-and-textencoder)
4. [DOM Child Replacement and Custom Events](#4-dom-child-replacement-and-custom-events)
- [Atomic Child Replacement and Clearing (`Element.prototype.replaceChildren()`)](#atomic-child-replacement-and-clearing-elementprototypereplacechildren)
- [Constructing Standard and Custom Events (`new Event()` and `new CustomEvent()`)](#constructing-standard-and-custom-events-new-event-and-new-customevent)
## Use-Case Guide Matrix
For temporal, scheduling, and security workflows, use these guides:
| Workflow / Domain | Guide |
| :--- | :--- |
| Calculate exact durations (`years`, `months`, `days`) between dates/events | `calculate-event-differentials` (via `npx -y modern-web-guidance@latest retrieve "calculate-event-differentials"`) |
| Represent dates (`PlainDate`), wall-clock times (`PlainTime`), or recurring rules without time-zone shift bugs | `capture-location-agnostic-data` (via `npx -y modern-web-guidance@latest retrieve "capture-location-agnostic-data"`) |
| Convert instants across IANA time zones (`ZonedDateTime`) with DST disambiguation | `coordinate-global-events` (via `npx -y modern-web-guidance@latest retrieve "coordinate-global-events"`) |
| Sort/compare nanosecond-precision timestamps (`Temporal.Instant.compare`) | `sort-high-precision-timestamps` (via `npx -y modern-web-guidance@latest retrieve "sort-high-precision-timestamps"`) |
| Project dates into non-Gregorian calendars (`hebrew`, `islamic-civil`, `japanese`, `chinese`) | `support-global-calendar-systems` (via `npx -y modern-web-guidance@latest retrieve "support-global-calendar-systems"`) |
| Sanitize untrusted HTML strings before DOM insertion | `sanitize-untrusted-html` (via `npx -y modern-web-guidance@latest retrieve "sanitize-untrusted-html"`) |
---
## 1. Immutable Data, Deep Cloning, and Grouping
### Deep Cloning with `structuredClone()`
Deep-copy nested objects, arrays, built-in platform types with `structuredClone(value)`, without JSON round trip.
#### Guidelines
- DO use `structuredClone(value)` not `JSON.parse(JSON.stringify(value))`/recursive utilities (`_.cloneDeep`) to copy structured state.
- DO use `structuredClone()` to keep cyclic references, shared references (DAGs), `Date`, `RegExp`, `Map`, `Set`, `ArrayBuffer`, `TypedArray`, `DataView`, `BigInt`, `Error` instances, `undefined` property values, `NaN`, `Infinity`, `-0`, and sparse array holes.
- DO pass `{ transfer: [arrayBuffer] }` to move `ArrayBuffer`/`MessagePort` ownership without copying.
- DO NOT replace `JSON.parse(JSON.stringify(value))` with `structuredClone(value)` when callers need JSON wire normalization/transforms:
- Convert `Date` to ISO-8601 (`Date.prototype.toJSON()`), apply `JSON.stringify` `replacer` allowlists/redactions/`JSON.parse` `reviver`.
- Call custom `.toJSON()` methods on objects. `structuredClone()` ignores inherited/non-enumerable `.toJSON()` and throws `DataCloneError` for own enumerable function properties like `.toJSON`/imported library singleton/options methods.
- Strip `undefined`, Function, `Symbol` keys; convert `NaN`, `Infinity`, `-Infinity`, sparse holes to `null` (`-0` to `+0`); break shared DAG references (`a.x !== a.y` so callers mutate aliased branches independently).
- DO NOT pass non-cloneable values to `structuredClone()`. It throws `DOMException` (`DataCloneError`) for:
- Functions/library singletons/options objects with own enumerable methods (`JSON.stringify` omits function properties on objects/turns array elements into `null`).
- `Symbol` values/`Symbol`-keyed properties (`JSON.stringify` ignores them).
- DOM nodes (`Element`, `Document`, `Node`); live browser/WebIDL objects (`window.location`, `localStorage`, `element.dataset` (`DOMStringMap`), `getComputedStyle(el)` (`CSSStyleDeclaration`), DOM `Event`, `URLSearchParams`, `FormData`, `Headers`; serializable geometry like `DOMRect` clones); `Promise`, `WeakMap`, `WeakSet`; any `Proxy` (generic wrappers/reactive stores like Vue `reactive()`, MobX observables).
- DO NOT expect `structuredClone()` to preserve class prototypes, class methods, non-enumerable properties, property descriptors, `#private` fields. Like `JSON.parse(JSON.stringify(...))`, it strips prototypes to `Object.prototype`, drops non-enumerable and `#private` fields, and evaluates enumerable getters once to plain data.
> [!NOTE]
> `structuredClone` is host-provided global, not intrinsic ECMAScript global. Isolated Node.js `vm.createContext({})` sandboxes/legacy test environments without host globals can leave it `undefined` unless injected.
#### Code Example

```js
const original = {
  id: 'session-42',
  createdAt: new Date('2026-03-15T12:00:00Z'),
  tags: new Set(['admin', 'audit']),
  metrics: new Float64Array([0.98, 0.99]),
  optionalNote: undefined,
};
original.self = original; // Circular reference

const copy = structuredClone(original);

console.assert(copy !== original);
console.assert(copy.createdAt instanceof Date);
console.assert(copy.tags instanceof Set && copy.tags !== original.tags);
console.assert(copy.self === copy);
console.assert('optionalNote' in copy && copy.optionalNote === undefined);
```
---
### Non-Mutating Array Copies and Reverse Search
Use copying array methods (`.toSorted()`, `.toReversed()`, `.toSpliced()`, `.with()`) and reverse search (`.findLast()`, `.findLastIndex()`) to transform/query arrays without mutating source/shallow clones.
#### Guidelines
- DO use `array.toSorted(compareFn)` not `[...array].sort(compareFn)`, `array.slice().sort(compareFn)`, `Array.from(array).sort(compareFn)`.
- DO use `array.toReversed()` not `[...array].reverse()`/`array.slice().reverse()`.
- DO use `array.toSpliced(start, deleteCount, ...items)` for immutable insertions, deletions, and replacements, not clone plus `.splice()`.
- DO use `array.with(index, value)` (supports negative indices) for single-index updates, not copy plus `clone[index] = value`.
- DO use `array.findLast(predicate)` and `array.findLastIndex(predicate)` not `[...array].reverse().find(predicate)`/manual index reversal.
- DO NOT refactor `arr.slice().reverse().findIndex(fn)` without auditing multi-argument callbacks and `-1` miss math. `findLast()`/`findLastIndex()` pass original forward `index` to `(item, index, arr)`, not reversed index. `arr.length - 1 - (-1) === arr.length` is out of bounds on miss; `findLastIndex()` returns `-1`.
- DO NOT drop `[...iterable]` / `Array.from()` conversion for `string`, non-Array iterable, array-like (`Set`, `Map.keys()`, `Map.values()`, generator, `NodeList`, `HTMLCollection`, `arguments`). `.toSorted()`/`.toReversed()` on `string`, `Set`, `NodeList` throws `TypeError`. Convert first, then chain mutating method (`[...set].sort(compareFn)`, `[...nodeList].reverse()`, `Array.from(str).toReversed().join('')`) to avoid redundant copies.
- DO NOT replace `[...typedArray].sort()` with `typedArray.toSorted()` unless numeric ordering and `TypedArray` return type are intended: `Array.prototype.sort()` / `.toSorted()` converts elements to UTF-16 strings by default (`[10, 2].toSorted()` yields `[10, 2]`). `%TypedArray%.prototype.toSorted()` sorts numerically (`new Uint8Array([10, 2]).toSorted()` yields `Uint8Array [2, 10]`) and returns `TypedArray`, not plain `Array`.
- `%TypedArray%.prototype` does not implement `.toSpliced()` (TypedArrays have fixed byte lengths).
- DO NOT use `.toSorted()`/`.toReversed()` when code relies on sparse holes (`!(i in arr)`). Copying methods produce dense arrays where holes become `undefined` (`0 in [, 1].toReversed()` is `true`); `Array.prototype.slice()`, `.sort()`, `.reverse()` preserve empty slots.
#### Code Example

```js
const tasks = [
  { id: 1, priority: 2, status: 'done' },
  { id: 2, priority: 5, status: 'open' },
  { id: 3, priority: 1, status: 'done' },
];

// Immutable sort and single-element update without mutating `tasks`
const byPriority = tasks.toSorted((a, b) => b.priority - a.priority);
const reopened = tasks.with(-1, { ...tasks.at(-1), status: 'open' });

// Reverse search without allocating a reversed copy
const lastCompleted = tasks.findLast((task) => task.status === 'done');
const lastCompletedIndex = tasks.findLastIndex((task) => task.status === 'done');
```
---
### Grouping Iterable Collections (`Object.groupBy()` and `Map.groupBy()`)
Use `Object.groupBy(items, callbackFn)` and `Map.groupBy(items, callbackFn)` to split any iterable into buckets in one step.
#### Guidelines
- DO use `Object.groupBy(items, (item, index) => key)` not `items.reduce((acc, item) => { (acc[key] ??= []).push(item); return acc; }, {})` for string/symbol keys when buckets hold unchanged originals. `Object.groupBy()` uses `CreateDataProperty`, so keys like `'constructor'`/`'toString'` never collide with `Object.prototype`.
- DO use `Map.groupBy(items, (item, index) => key)` for object references, class instances, primitive keys whose non-string types (`number`, `boolean`, `undefined`, `BigInt`) must survive without `ToPropertyKey` coercion. `Object.groupBy()` coerces keys with `String(key)`, so objects become `'[object Object]'`.
- DO use `Object.hasOwn(groups, key)`/nullish coalescing (`groups[key] ?? []`) to read `Object.groupBy()` buckets.
- DO NOT call `Object.prototype` methods (`groups.hasOwnProperty(key)`)/test `grouped instanceof Object` on `Object.groupBy()` results. It returns `null`-prototype object (`Object.getPrototypeOf(grouped) === null`, `grouped instanceof Object === false`); `groups.hasOwnProperty` is `undefined`, calls throw `TypeError`.
- DO NOT replace `.reduce()` accumulators that transform elements (`acc[key].push(item.id)`), compute scalar aggregations (counts, sums, min/max), pre-seed empty keys with zero matches. `Object.groupBy()` creates keys only for items present in `items`.
#### Code Example

```js
const deliveries = [
  { id: 'd1', region: 'eu-west', weightKg: 4.2 },
  { id: 'd2', region: 'us-east', weightKg: 1.1 },
  { id: 'd3', region: 'eu-west', weightKg: 8.5 },
];

// String-keyed null-prototype dictionary of arrays
const byRegion = Object.groupBy(deliveries, (item) => item.region);
const euShipments = byRegion['eu-west'] ?? [];

// Non-string or object keys preserved in a Map
const heavyKey = { tier: 'heavy' };
const standardKey = { tier: 'standard' };
const byTier = Map.groupBy(deliveries, (item) =>
  item.weightKg >= 5 ? heavyKey : standardKey,
);
```
---
## 2. Asynchronous Coordination, Cancellation, and Error Chaining
### Externalized Promise Settlement (`Promise.withResolvers()`)
Use `Promise.withResolvers()` when promise `resolve`/`reject` callbacks must be stored/called outside `new Promise` executor scope (like event listeners, worker message handlers, stream queues, cancellation tokens).
#### Guidelines
- DO use `const { promise, resolve, reject } = Promise.withResolvers()` not mutable outer variables (`let resolve, reject; const promise = new Promise((res, rej) => { resolve = res; reject = rej; });`)/`Promise.withResolvers.call(SubPromise)` for `Promise` subclass.
- DO keep standard `new Promise((resolve, reject) => { ... })` when operation is self-contained in executor callback.
- DO NOT move synchronous setup out of `new Promise((resolve, reject) => { ... })` executor into `Promise.withResolvers()` without `try / catch` calling `reject(err)`. Synchronous throws in executor reject promise; throws after `Promise.withResolvers()` become uncaught exceptions.
#### Code Example

```js
export function createRequestGate() {
  const { promise, resolve, reject } = Promise.withResolvers();
  return {
    waitUntilReady: () => promise,
    open: (config) => resolve(config),
    abort: (reason) => reject(new Error(`Gate aborted: ${reason}`)),
  };
}
```
---
### Declarative Timeout and Composite Cancellation (`AbortSignal.timeout()` and `AbortSignal.any()`)
Use `AbortSignal.timeout(ms)` for time-bounded async operations and `AbortSignal.any(signals)` to combine cancellation sources without manual timers.
#### Guidelines
- DO pass `{ signal: AbortSignal.timeout(ms) }` to `fetch()`, `addEventListener()`, streams, abortable APIs, not one-off `AbortController` and `setTimeout(() => controller.abort(), ms)`.
- DO combine user cancellation (`AbortController`) with deadline via `AbortSignal.any([controller.signal, AbortSignal.timeout(ms)])`. Composite signal aborts when first input aborts and propagates its `reason`.
- DO check `'TimeoutError'` and `'AbortError'` in `error.name` in `catch` blocks when distinguishing user cancellation from deadline matters.
- DO NOT assume `AbortSignal.timeout(ms)` aborts with `error.name === 'AbortError'`. `controller.abort()` with no arguments sets `signal.reason` to `DOMException(..., 'AbortError')`; `AbortSignal.timeout(ms)` sets `DOMException(..., 'TimeoutError')` (`error.name === 'TimeoutError'`, `err.code === DOMException.TIMEOUT_ERR` / `23`).
- DO NOT pass `0`-arg/negative delays to `AbortSignal.timeout(ms)` (missing `ms` throws `TypeError`; negative delays throw `RangeError`/`TypeError`). It uses unref'd Node.js timer and doesn't keep event loop alive. Do not replace manual `AbortController` + `setTimeout` timers reset on activity (sliding/idle debounce)/needing custom abort reason before expiry.
#### Code Example

```js
export async function fetchJsonWithDeadline(url, userSignal, timeoutMs = 5_000) {
  const signal = userSignal
    ? AbortSignal.any([userSignal, AbortSignal.timeout(timeoutMs)])
    : AbortSignal.timeout(timeoutMs);

  try {
    const response = await fetch(url, { signal });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} for ${url}`);
    }
    return await response.json();
  } catch (err) {
    if (err instanceof DOMException && err.name === 'TimeoutError') {
      throw new Error(`Request to ${url} timed out after ${timeoutMs}ms`, { cause: err });
    }
    throw err;
  }
}
```
---
### Chaining Error Causes with Error Cause Options
Attach caught error with `{ cause }` when wrapping and re-throwing across layers.
#### Guidelines
- DO pass `{ cause: err }` as second argument to `new Error(message, { cause: err })` (or built-in subclasses: `TypeError`, `RangeError`, `SyntaxError`, `URIError`, `EvalError`, `AggregateError`). Custom `Error` subclasses must accept/forward `(message, options)` to `super(message, options)` to keep `.cause`.
- DO replace string-concatenated re-throws (`new Error('Failed: ' + err.message)`) with `new Error(message, { cause: err })` when concatenation only replaced structured chaining. Keep `${err.message}` with `{ cause: err }` when callers/tests assert on `.message`. Do not mutate `wrapper.cause = err` after construction (enumerable, not non-enumerable spec property).
- DO NOT expose raw `cause` chains to untrusted client responses if errors contain sensitive database queries, file paths, credentials. Log full `error.cause` server-side; sanitize client-facing payloads.
#### Code Example

```js
export class ProfileLoadError extends Error {
  constructor(message, options) {
    super(message, options);
    this.name = 'ProfileLoadError';
  }
}

export async function loadUserProfile(userId, readRecord) {
  try {
    const raw = await readRecord(`users:${userId}`);
    return JSON.parse(raw);
  } catch (err) {
    throw new ProfileLoadError(
      `Failed to load profile for user "${userId}": ${err.message}`,
      { cause: err },
    );
  }
}
```
---
## 3. URL Query Manipulation and Binary Text Encoding
### Parsing and Constructing Query Strings (`URLSearchParams`)
Use `URLSearchParams` (and `new URL(input, base).searchParams`) to parse, inspect, mutate, serialize query strings not `.split('&')`/`.split('=')` loops/`decodeURIComponent`.
#### Guidelines
- DO use `new URLSearchParams(search)` to read/mutate parameters (`.get(key)`, `.getAll(key)`, `.has(key)`, `.set(key, value)`, `.toString()`)/build plain object with `Object.fromEntries(new URLSearchParams(search))`.
- DO use `new URL(fullUrl, baseOrigin).searchParams` for full URL (`https://example.com/path?a=1#section`), not `new URLSearchParams(fullUrl)`. Constructor strips only one leading `?` and treats `https://example.com/path?a` as part of first key.
- DO use `URLSearchParams` to preserve `=` in values (like Base64 padding `?token=aGVsbG8=`, `.split('=')[1]` truncates) and avoid `Object.prototype` pollution in maps.
- DO account for these `application/x-www-form-urlencoded` rules in `URLSearchParams`:
- Plus (`+`) decoding: `URLSearchParams` decodes `+` as space (`' '`); `decodeURIComponent('a+b')` preserves `a+b`. Encode literal `+` values (phone numbers, Base64) as `%2B` at source.
- Valueless flags (`?debug` vs `?debug=`): Both normalize to `""` (`params.has('debug') === true`, `params.get('debug') === ''`); custom `split('=')` parsers sometimes assign `undefined`/`true`.
- Duplicate keys (`?tag=a&tag=b`): `params.get('tag')` returns first value (`'a'`), `Object.fromEntries(params)` keeps last (`'b'`), `params.getAll('tag')` returns `['a', 'b']`.
- Invalid percent-encoding, bracket keys, and `'??'`: Non-hex escapes (`%ZZ`) stay `'%ZZ'`; invalid UTF-8 (`%E0%A4%A`) becomes `\uFFFD` without throwing (keep `decodeURIComponent` in `try / catch` for strict rejection). Bracket keys (`?ids[]=1&user[name]=alice`) stay flat literals. Only one leading `?` is stripped (`new URLSearchParams('??a=1')` keeps `'?a'` first).
- DO NOT pass `location.hash`/hash-routing fragments to `new URLSearchParams(...)`. It doesn't strip `#`, so `'#tab=2'` parses key as `'#tab'` (use `slice(1)`). Extract query after `?` first (`hash.slice(hash.indexOf('?') + 1)`) for hash routes (`'#/route?a=1'`).
- DO NOT use `URLSearchParams` for semicolon-delimited strings (like `document.cookie`/RFC 6265 `Cookie` headers); it splits only on `&`.
#### Code Example

```js
// Parsing a query string into a plain object (last value wins on duplicate keys)
const query = '?filter=active&token=eyJhbGciOiJIUzI1NiJ9==&tag=js&tag=web';
const params = new URLSearchParams(query);

const token = params.get('token'); // 'eyJhbGciOiJIUzI1NiJ9==' (preserves trailing '==')
const allTags = params.getAll('tag'); // ['js', 'web']
const lastWinsDict = Object.fromEntries(params); // { filter: 'active', token: '...', tag: 'web' }

// Mutating query parameters on a full URL safely
const endpoint = new URL('https://api.example.com/v1/items?page=1#results');
endpoint.searchParams.set('page', '2');
endpoint.searchParams.append('limit', '50');
```
---
### Binary UTF-8 Text Decoding and Encoding (`TextDecoder` and `TextEncoder`)
Convert `Uint8Array` byte buffers and JS strings with `TextDecoder` and `TextEncoder`.
#### Guidelines
- DO use `new TextDecoder().decode(bytes)`, not `decodeURIComponent(escape(binaryString))`, `String.fromCharCode.apply(null, bytes)`, `String.fromCharCode(...bytes)`, for UTF-8 byte buffers. `String.fromCharCode` treats bytes as UTF-16 code units, corrupting multi-byte UTF-8 to Latin-1 mojibake and overflowing stack at ~65 KB+. `Uint16Array` values `> 0xFF` are 16-bit code units, not UTF-8 bytes.
- DO use `new TextEncoder().encode(str)` to encode strings as UTF-8 `Uint8Array` bytes not manual character-code loops.
- DO reuse one `TextDecoder` with `decoder.decode(chunk, { stream: true })` for chunked streams (`ReadableStream`, WebSocket frames, file chunks), then `decoder.decode()` to flush. Split multi-byte code points reassemble cleanly.
- DO pass `{ fatal: true }` when invalid UTF-8 must throw `TypeError`, not `\uFFFD` (note `TypeError`, not `URIError`; `decoder.decode(string)` always throws `TypeError`). Pass `{ ignoreBOM: true }` when leading UTF-8 BOM (`0xEF 0xBB 0xBF`) must not be stripped.
- DO use `new TextDecoder('latin1')` (or `'iso-8859-1'`) only for 1-byte-per-character mapping on large buffers without call-stack limits. Per WHATWG Encoding, both labels map to `windows-1252` (bytes `0x80`–`0x9F` decode as characters like `€` (`\u20AC`), not `\u0080`–`\u009F`).
- DO NOT use `new TextDecoder('utf-8')` not `String.fromCharCode` for raw 1-byte-per-code-unit binary strings (`0x00`–`0xFF`) for `btoa()`/`atob()`. Use `TextEncoder`/`TextDecoder` for UTF-8 text and chunked `String.fromCharCode` (or Node.js `Buffer.from(bytes).toString('base64')`) for raw binary to `btoa()`; UTF-8 `TextDecoder` output throws `InvalidCharacterError`.
#### Code Example

```js
const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });

// Encode string to UTF-8 Uint8Array and decode back without stack limits
const bytes = encoder.encode(' Modern Web Platform — 100% UTF-8');
const text = decoder.decode(bytes);

// Streaming decode across arbitrary chunk boundaries
export async function readUtf8Stream(readableStream) {
  const streamDecoder = new TextDecoder();
  let output = '';
  for await (const chunk of readableStream) {
    output += streamDecoder.decode(chunk, { stream: true });
  }
  output += streamDecoder.decode(); // Flush any trailing bytes
  return output;
}
```
---
## 4. DOM Child Replacement and Custom Events
### Atomic Child Replacement and Clearing (`Element.prototype.replaceChildren()`)
Use `element.replaceChildren(...nodesOrStrings)` to clear container/replace all children in one operation.
#### Guidelines
- DO call `container.replaceChildren()` with no arguments to remove all `childNodes`, not `container.innerHTML = ''` (runs HTML parser; fails Trusted Types)/child-removal loops. Forward `for` loops over live `children`/`childNodes` skip every other node. `replaceChildren()` batches mutations into one `MutationObserver` `childList` record (`0` records on already-empty element) and fires Custom Element `disconnectedCallback()` via `[CEReactions]` after all removals, not per node.
- DO call `container.replaceChildren(...nodes)` to atomically clear and insert `Node`s/`DocumentFragment`s (`HierarchyRequestError` pre-validation fails atomically before mutating existing children).
- DO pass plain strings to `container.replaceChildren(text)` for literal text without HTML parsing (note `el.replaceChildren('')` inserts empty `Text` node with `childNodes.length === 1`, unlike `el.replaceChildren()`).
- DO call `templateElement.content.replaceChildren(...)` to clear/replace `<template>` contents; `templateElement.replaceChildren()` leaves inert `content` `DocumentFragment` untouched. In TypeScript, narrow `Node` references to `ParentNode` (`Element`, `Document`, `DocumentFragment`); leaf `Node`s (`Text`, `Comment`) lack `replaceChildren()`.
- DO NOT replace `while (el.firstElementChild) el.removeChild(el.firstElementChild)` if inline `Text`/`Comment` nodes must stay (`replaceChildren()` removes all `childNodes`). Do not replace chained `a.innerHTML = b.innerHTML = ''` (`replaceChildren()` returns `undefined`)/`element.innerHTML = ''` on `<object>`/`<embed>` plugin containers/parser-asserting test harnesses. Do not pass raw HTML (`'<li>Item</li>'`) expecting parsed elements; for untrusted HTML, use `sanitize-untrusted-html` (via `npx -y modern-web-guidance@latest retrieve "sanitize-untrusted-html"`). Do not pass live `HTMLCollection`/`NodeList` (`source.children`) when `source` must keep copies.
#### Code Example

```js
export function renderNotificationList(listElement, messages) {
  const items = messages.map((msg) => {
    const li = document.createElement('li');
    li.className = 'notification-item';
    li.textContent = msg;
    return li;
  });

  // Atomically replaces all existing <li> children in a single DOM operation
  listElement.replaceChildren(...items);
}

// Clearing a <template> element's inert DocumentFragment
export function clearTemplate(templateEl) {
  templateEl.content.replaceChildren();
}
```
---
### Constructing Standard and Custom Events (`new Event()` and `new CustomEvent()`)
Use `new Event(type, options)`, `new CustomEvent(type, options)`, and specialized WebIDL event constructors not deprecated `document.createEvent()` and `initEvent()`/`initCustomEvent()`.
#### Guidelines
- DO use `new Event(type, { bubbles, cancelable, composed })` for standard notifications, `new CustomEvent(type, { detail, bubbles, cancelable, composed })` for structured `event.detail` payloads, and specialized WebIDL constructors (`new MouseEvent()`, `new KeyboardEvent()`, `new UIEvent()`) to replace `initMouseEvent` / `initKeyboardEvent` / `initUIEvent` (avoiding legacy `initKeyboardEvent` argument quirks and read-only `keyCode === 0` issues).
- DO set `bubbles: true` and `cancelable: true` when event must bubble/support `event.preventDefault()` (both default `false`). Set `composed: true` when crossing Shadow DOM boundary.
- DO NOT use `document.createEvent('Event')`, `document.createEvent('CustomEvent')`, `event.initEvent()`, `event.initCustomEvent()`. Do not pass non-`EventTarget` values for WebIDL dictionary fields (e.g. `relatedTarget: 0` in `MouseEventInit` throws `TypeError`).
#### Code Example

```js
// Dispatching a bubbling, shadow-piercing custom event with payload data
export function notifyFilterChange(filterPanel) {
  const filterChanged = new CustomEvent('filter-change', {
    detail: { category: 'architecture', minScore: 80 },
    bubbles: true,
    cancelable: true,
    composed: true,
  });

  return filterPanel.dispatchEvent(filterChanged);
}
```
