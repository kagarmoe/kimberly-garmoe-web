# Agentic JavaScript Tools

The Imperative API defines JavaScript tools with `document.modelContext.registerTool()`, ideal for SPAs that add/remove tools by route or user state.

WebMCP uses a producer/consumer architecture:
* **Web pages are tool producers:** Define and register tools with `document.modelContext.registerTool()`. That is all. **Do not call `getTools()` or `executeTool()` on the page to expose tools to agents.**
* **Browser and extension agents are primary consumers:** Browser-provided agents (built-in agent, extensions, DevTools, system assistants) discover and invoke registered tools out-of-band via internal platform mechanisms.
* **In-page agents and test harnesses:** `getTools()` and `executeTool()` serve in-page JavaScript assistants (e.g. chat widget or `<iframe>`) and test suites discovering and invoking tools directly in the page.

## Registration and Lifecycle

Register with a definition object and optional options (`ModelContextRegisterToolOptions`) with two optional members:
* `signal`: `AbortSignal` that unregisters the tool when no longer needed.
* `exposedTo`: Origin strings letting listed document-tree documents discover/execute the tool across frames.

### Lifecycle Handling with `AbortController`

WebMCP has no `unregisterTool()`: pass an `AbortSignal` at registration and abort it to unregister.

```javascript
const controller = new AbortController();

await document.modelContext.registerTool({
  name: "get_user_preferences",
  description: "Retrieves the user's saved preferences.",
  inputSchema: { type: "object", properties: {} },
  execute() {
    const prefs = localStorage.getItem("user_prefs");
    return prefs ? JSON.parse(prefs) : { theme: "light" };
  },
  annotations: { readOnlyHint: true }
}, { signal: controller.signal });

// To unregister the tool (e.g., on component unmount):
controller.abort();
```

Aborting the registration signal unregisters only the tool, not running executions. Long-running tools must honor the per-execution signal below, or unregistering leaves orphaned requests and stale UI updates.

### Signaling pending registration with `waitForToolsUntil()`

Since Chrome 160, `document.modelContext.waitForToolsUntil(promise)` tells browser agents to wait for `promise` to settle before reading page tools. Without it, mid-update reads can see an empty or stale list (e.g. SPA route loads, lazy module init).

* **Use it when registration depends on async work** after page start (e.g. SPA route changes, fetching data/code before `registerTool()`). Pass a promise that settles when all those tools register. Standalone sync `registerTool()` calls need none.
* **Call it as needed.** Page tools are ready when every passed promise settles (fulfilled or rejected).
* **It cannot block agents forever.** Agents time out (currently 10 seconds in Chrome), even if a promise never settles. Do not rely on it for longer work.

```javascript
let controller;

function onRouteChange(route) {
  // Unregister the previous route's tools.
  controller?.abort();
  controller = new AbortController();
  const { signal } = controller;

  const toolsUpdated = (async () => {
    // Load the new route's tools asynchronously before registering them.
    const tools = await loadRouteTools(route);
    if (signal.aborted) return;
    await Promise.allSettled(tools.map((tool) =>
      document.modelContext.registerTool(tool, { signal })
    ));
  })();
  // Agents wait for the new route's tools instead of reading an empty or partial list.
  // Optional chaining: earlier WebMCP versions support registerTool() but not waitForToolsUntil().
  document.modelContext.waitForToolsUntil?.(toolsUpdated);
}
```

### Controlling cross-origin tool exposure with `exposedTo`

By default a tool is private to its document and same-origin frames. If your app is in an `<iframe>` (or embeds third-party widgets) and ancestor/sibling frames must discover and invoke it, set allowed origins in `exposedTo`.

```javascript
const controller = new AbortController();

await document.modelContext.registerTool({
  name: "get_cart_items",
  description: "Retrieves items currently in the user's shopping cart.",
  inputSchema: { type: "object", properties: {} },
  async execute(input, { signal }) {
    return await cartService.getItems({ signal });
  },
  annotations: { readOnlyHint: true },
}, {
  signal: controller.signal,
  exposedTo: ["https://checkout.example.com"],
});
```

* **Mutual opt-in handshake**: Cross-origin discovery needs opt-in from both sides: provider authorizes consumer origin via `exposedTo`; consumer requests provider origin via `getTools({ fromOrigins: [...] })`. Without `fromOrigins`, `getTools()` queries same-origin documents only.
* **Origin matching**: The registering origin always has access. `exposedTo` origins discover via `document.modelContext.getTools({ fromOrigins: [...] })` and execute via `document.modelContext.executeTool()`.
* **Security requirement**: Every `exposedTo` origin MUST be potentially trustworthy (HTTPS or localhost). Invalid or non-secure origins reject `registerTool()` with a `SecurityError`.
* **Scope**: `exposedTo` controls in-page cross-document discovery across document-tree frames.

## Defining Parameters

Define parameters (params) with `inputSchema`: a **JSON Schema** object describing expected data.

```javascript
await document.modelContext.registerTool({
  name: "calculate_area",
  description: "Calculates the area of a rectangle.",
  inputSchema: {
    type: "object",
    properties: {
      width: { type: "number", description: "The width of the rectangle." },
      height: { type: "number", description: "The height of the rectangle." }
    },
    required: ["width", "height"]
  },
  execute(input) {
    // input is { width: 10, height: 20 }
    return input.width * input.height;
  },
  annotations: { readOnlyHint: true }
});
```

## Writing Tool and Parameter Descriptions

The agent has the full `inputSchema`; `description` needs only tool purpose and when to use it. **DO NOT** repeat parameter names, types, `enum` values, defaults, or limits there; declare them in the schema (`enum`, `default`, `minimum`/`maximum`). Parameter descriptions likewise state value meaning, not type or allowed values.

The browser does not validate arguments against `inputSchema` or apply `default` values. Do both in `execute`.

```javascript
const SORT_ORDERS = ["newest", "price_low_to_high"];

await document.modelContext.registerTool({
  name: "search_products",
  // Don't list the sort orders here, even via SORT_ORDERS: `enum` already does.
  description: "Searches the product catalog by keyword. Use when the user wants to find or compare products.",
  inputSchema: {
    type: "object",
    properties: {
      query: { type: "string", description: "Words to search for." },
      sort: { type: "string", enum: SORT_ORDERS, default: "newest", description: "Order of the results." },
    },
    required: ["query"],
  },
  async execute({ query, sort = "newest" }, { signal }) {
    if (typeof query !== "string" || !SORT_ORDERS.includes(sort)) {
      return { error: "Pass a search query and a supported sort order.", sortOrders: SORT_ORDERS };
    }
    return await productService.search({ query, sort }, { signal });
  },
  annotations: { readOnlyHint: true },
});
```

## Declaring Return Values with `outputSchema`

Since Chrome 159, a tool definition takes optional `outputSchema`: a JSON Schema object describing the `execute` return value.

* **Separate intent from structure**: Keep `description` on what the tool does and when to call it. **DO NOT** list returned property names, types, or chaining IDs there; declare them in `outputSchema`.
* **Use `outputSchema` selectively**: Add it to multi-field read/search tools, mutating actions returning state (e.g. `{ items, subtotal, total }` after cart update), and tools returning chained IDs. Omit on narrow obvious reads (e.g. one number), status/confirmation actions, and UI navigation tools; each schema costs prompt tokens.
* **Keep `execute()` aligned with `outputSchema`**: Return JSON-serializable data matching the schema. Agents can validate and return a tool error instead of mismatched results. Include structured errors: if `execute` can return `{ error: "..." }`, allow that shape in `outputSchema` (e.g. `anyOf`), or the agent may never see it.

```javascript
await document.modelContext.registerTool({
  name: "search_flights",
  // Say what the tool does and when to use it; the result shape lives in `outputSchema`.
  description: "Searches available flights between two airports. Use before booking a flight.",
  inputSchema: {
    type: "object",
    properties: {
      from: { type: "string", description: "Departure airport IATA code." },
      to: { type: "string", description: "Arrival airport IATA code." },
    },
    required: ["from", "to"],
  },
  outputSchema: {
    anyOf: [
      {
        type: "object",
        properties: {
          flights: {
            type: "array",
            items: {
              type: "object",
              properties: {
                // Declared here so the agent knows to pass it to `book_flight`.
                flightId: { type: "string", description: "Pass to book_flight." },
                departureTime: { type: "string", format: "date-time" },
                price: { type: "number" },
              },
              required: ["flightId", "departureTime", "price"],
            },
          },
        },
        required: ["flights"],
      },
      // Allow the structured error payload so validation doesn't swallow it.
      {
        type: "object",
        properties: { error: { type: "string" } },
        required: ["error"],
      },
    ],
  },
  async execute({ from, to }, { signal }) {
    if (typeof from !== "string" || typeof to !== "string") {
      return { error: "Pass departure and arrival airport codes." };
    }
    try {
      const flights = await flightService.search({ from, to }, { signal });
      // Return only the declared fields, matching `outputSchema`.
      return {
        flights: flights.map(({ id, departureTime, price }) => ({ flightId: id, departureTime, price })),
      };
    } catch (err) {
      // A cancelled execution is re-thrown, not returned as an error value.
      if (signal.aborted) throw err;
      // Matches the `{ error }` branch of `outputSchema`, so the agent sees the message.
      return { error: err instanceof Error ? err.message : String(err) };
    }
  },
  annotations: { readOnlyHint: true },
});
```

## Execution Patterns

`execute` always receives two arguments: the input object and an options object with an `AbortSignal`: `execute(inputObject, { signal })`.

### When to use `async execute`
Use `async` for Promise-returning or slow operations:
- **Network calls**: Fetch API data.
- **Asynchronous Storage**: Access IndexedDB.
- **External Events**: Wait for a state change or animation end.

```javascript
async execute(input, { signal }) {
  const response = await fetch(`/api/data/${input.id}`, { signal });
  return await response.json();
}
```

### When to use `execute` (Synchronous)
Use a synchronous function for immediate operations; it completes before cancellation can be observed, so it may ignore the signal:
- **Pure logic**: Math, filtering, sorting in-memory data.
- **Synchronous state**: Reading `localStorage` or a sync state manager.

```javascript
execute(input) {
  return input.items.filter(item => item.active);
}
```

### Handling errors in `execute`

If `execute` throws/rejects, the agent gets only a generic failure; the message is not forwarded. For actionable/recoverable errors (e.g. invalid input, missing items, failed HTTP status), **DO NOT** `throw new Error(...)`. Return a structured error payload so the AI agent gets details and can self-correct or retry:

```javascript
execute({ itemName }) {
  const item = menuItems.find((entry) => entry.name.toLowerCase() === itemName.toLowerCase());
  if (!item) {
    // Return the error as a value instead of throwing, so the agent receives the message:
    return {
      error: `Menu item "${itemName}" not found.`,
      availableItems: menuItems.map((entry) => entry.name),
    };
  }
  return item;
}
```

Re-throw only on cancellation (`signal.aborted` is `true`).

### Cancelling in-flight executions

The user/agent starts cancellation. **MANDATORY:** Tools making network requests or long-running async work MUST honor `signal`; else cancelled executions keep consuming resources and can write stale UI data after the agent moves on.

* **APIs accepting a signal** (`fetch()`, `addEventListener()`, `ReadableStream` readers): pass `signal` through.
* **APIs not accepting a signal** (`setTimeout`, `setInterval`, polling loops, `await`-heavy pipelines): call `signal.throwIfAborted()` between steps and/or reject on `signal.addEventListener('abort', ...)`. Timers accept no signal; clear them in the abort listener.

```javascript
await document.modelContext.registerTool({
  name: "fetch_tool",
  description: "Fetch the text content of a URL and show it on the page.",
  inputSchema: {
    type: "object",
    properties: {
      url: { type: "string", description: "The URL to fetch" },
      priority: {
        type: "string",
        enum: ["high", "low", "auto"],
        description: "Relative network priority for the request",
      },
    },
    required: ["url"],
  },
  execute: async ({ url, priority }, { signal }) => {
    const output = document.querySelector("pre");
    output.textContent = "Loading…";
    try {
      // Passing `signal` aborts the network request the moment execution is cancelled.
      const response = await fetch(url, { priority, signal });
      if (!response.ok) {
        output.textContent = "";
        return { error: `Request failed with status ${response.status}` };
      }
      const text = await response.text();
      output.textContent = text;
      return text;
    } catch (err) {
      // Roll back the UI state this execution set, so a cancelled run leaves no trace.
      output.textContent = "";
      if (signal.aborted) {
        // The execution was cancelled: re-throw instead of returning an error value.
        throw err;
      }
      // Return other errors as a value instead of throwing, so the agent receives the message.
      return { error: err instanceof Error ? err.message : String(err) };
    }
  },
  annotations: { readOnlyHint: true }
});
```

## Flagging Consequential Tools

Since Chrome 154, `annotations` supports `consequentialHint`. Set `true` for high-stakes, irreversible, or real-world actions (booking travel, moving money, sending messages, deleting data) so agents request explicit confirmation first.

```javascript
await document.modelContext.registerTool({
  name: 'book_flight',
  description: 'Book a flight for the user with confirmed flight details.',
  inputSchema: {
    type: 'object',
    properties: {
      flightId: { type: 'string', description: 'ID of the flight to book' },
      passengers: { type: 'number', description: 'Number of tickets to purchase' },
    },
    required: ['flightId', 'passengers'],
  },
  execute: async ({ flightId, passengers }, { signal }) => {
    // Forward `signal` to the transaction API to honor cancellation:
    return await bookFlightReservation({ flightId, passengers }, { signal });
  },
  annotations: {
    readOnlyHint: false,      // This tool mutates state (it makes a booking).
    consequentialHint: true,  // Spends money and is not trivially reversible.
    untrustedContentHint: false, // Output is first-party data, not third-party content.
  }
});
```

**MANDATORY:** `consequentialHint` is a hint, not enforcement: it does not block execution alone, and older browsers do not prompt. Keep any in-app confirmation the action needs.

## Flagging Debugging Tools

Since Chrome 156, `annotations` supports `debugging`. Set `annotations.debugging` `true` for debugging/developer tooling, not end-user tasks (e.g. dumping app state, toggling flags, seeding test data). Agents can distinguish developer-only from user-facing tools. Default `false`. In-page agents/test harnesses read it from `RegisteredTool.annotations.debugging` via `getTools()`.

```javascript
await document.modelContext.registerTool({
  name: "dump_app_state",
  description: "Returns a snapshot of the internal application store for debugging.",
  execute() {
    return appStore.getState();
  },
  annotations: {
    readOnlyHint: true, // Only reads state.
    debugging: true,    // Developer tooling, not an end-user action.
  }
});
```

## In-Page Agents and Testing (`getTools` and `executeTool`)

**Pages do not need `getTools()` or `executeTool()` to expose tools to AI agents.** `document.modelContext.registerTool()` is all browser agents, extensions, DevTools, and system assistants need to discover/execute tools out-of-band.

`getTools()` and `executeTool()` serve consumers inside JavaScript:
1. **In-page JavaScript agents:** An assistant, copilot widget, or chat UI in the page or `<iframe>` that discovers tools from the page or accessible document-tree frames and invokes them for the user.
2. **Automated testing/debugging:** Test suites (e.g. Playwright, Vitest, in-browser unit tests) inspecting registered metadata and simulating invocations without a live external LLM harness.

### Discovering available tools with `getTools()`

In-page agents call `document.modelContext.getTools()` for an array of `RegisteredTool` objects from the current document and accessible document-tree frames.

Since Chrome 155, `RegisteredTool.inputSchema` returns directly as a JavaScript object (a deep copy of the registration schema); mutating it does not alter the registered tool schema.

```javascript
// Example: An in-page AI assistant discovering tools available on the page:
const tools = await document.modelContext.getTools();

// In-page agents can listen for tools being registered or unregistered dynamically:
document.modelContext.addEventListener("toolchange", async () => {
  const updatedTools = await document.modelContext.getTools();
  console.log(`Active tools updated: ${updatedTools.map((t) => t.name).join(", ")}`);
});
```

To discover tools in cross-origin descendant iframes (which must grant access via `exposedTo` at registration), pass `fromOrigins` in options:

```javascript
// Query tools registered in the embedded cart frame that exposed them to this checkout origin:
const cartTools = await document.modelContext.getTools({
  fromOrigins: ["https://cart.example.com"],
});
```

### Invoking tools with `executeTool()`

In-page agents/test scripts call `document.modelContext.executeTool(tool, inputObject, options)` to run a registered tool on its registration document. The promise resolves to the stringified result of its `execute` callback.

Since Chrome 155, `executeTool()` takes a plain JavaScript object for `inputObject`, matching your tool `execute` callback input.

```javascript
// 1. Discover the tool (typically done during agent initialization or test setup):
const tools = await document.modelContext.getTools();
const areaTool = tools.find((t) => t.name === "calculate_area");

if (areaTool) {
  const controller = new AbortController();
  // Example input payload matching the tool's inputSchema:
  const inputObject = { width: 10, height: 20 };
  const options = { signal: controller.signal };

  // 2. Pass input arguments as a JavaScript object, with a JSON string fallback for Chrome <155:
  let resultString;
  try {
    resultString = await document.modelContext.executeTool(areaTool, inputObject, options);
  } catch (err) {
    if (err?.message?.startsWith("Failed to parse input")) {
      resultString = await document.modelContext.executeTool(
        areaTool,
        JSON.stringify(inputObject),
        options
      );
    } else {
      // Re-throw real tool execution or cancellation errors:
      throw err;
    }
  }

  console.log("Execution output string:", resultString);
}
```

The returned promise rejects if:
* `inputObject` is not an object or cannot serialize to JSON (e.g. circular references or `BigInt`). Values omitted by JSON serialization (e.g. functions, `undefined`) are omitted from tool input and do not cause rejection.
* The execution aborts via `options.signal`.
* The tool unregistered before execution or hits an unhandled runtime error.

## Tool Factory Pattern

Pass context (e.g. stores or app instances) to tools via factory functions.

```javascript
export function createInventoryTool(inventoryManager) {
  return {
    name: "get_inventory",
    description: "Lists items in the inventory.",
    inputSchema: { type: "object", properties: {} },
    execute() {
      return inventoryManager.getItems();
    },
    annotations: { readOnlyHint: true }
  };
}
```

## TypeScript Types

In TypeScript projects, **DO NOT** hand-write `document.modelContext` declarations. Install official `webmcp-types` (`npm install --save-dev webmcp-types`) and add it to `tsconfig.json` (not picked up automatically):

```jsonc
{
  "compilerOptions": {
    "types": ["webmcp-types"]
  }
}
```

* `document.modelContext` is optional in types; guard with `if (document.modelContext)` before use.
* With inline `inputSchema`, the `execute` input type is inferred from the schema.
* Named types such as `WebMCP.ModelContextTool` are global (no import needed), useful for typing tool factories.

## Framework support

**MANDATORY:** For React, Angular, or Vue, use the official WebMCP integration below. **DO NOT** call `document.modelContext.registerTool()` from components or write a lifecycle wrapper. Integrations handle feature detection, `AbortSignal` cleanup, and scoping to the component/injector lifecycle. These APIs are experimental; check current signatures in package types/docs before coding.

| Framework | Package | API | Docs |
|---|---|---|---|
| React 18+ | `use-webmcp-tool` | `useWebMCP(options)`: one call per tool | npmjs.com/package/use-webmcp-tool |
| Angular | `@angular/core`, `@angular/forms/signals` | `provideExperimentalWebMcpTools([...])` (app or route providers), `declareExperimentalWebMcpTool(...)` (inside services), `provideExperimentalWebMcpForms()` + the `experimentalWebMcpTool` option on Signal Forms | angular.dev/ai/webmcp |
| Vue | `@vueuse/core` | `useWebMCP(options)` composable | vueuse.org/core/usewebmcp |

All guide rules still apply with these integrations:
* Keep the tool definition shape: `name`, `description`, `inputSchema`, `execute(input, { signal })`, and `annotations`.
* Follow description and annotation rules.
* Validate input and apply defaults in `execute`.
* Pass `signal` to long-running work.
* To offer a tool only sometimes, pass `enabled` (React, Vue). **DO NOT** wrap the hook or composable call in a condition.
* Integrations may wrap results and errors (e.g. `{ content, isError }`). Check integration docs before relying on error delivery.

## API Notes

*   **annotations**: (Optional) Tool metadata dictionary.
    *   **readOnlyHint**: (Optional) Set `true` if the tool reads data and changes no state. Agents then know when calls are safe.
    *   **consequentialHint**: (Optional, Chrome 154+) Set `true` for high-stakes, irreversible, or real-world actions so agents request user confirmation first.
    *   **untrustedContentHint**: (Optional) Set `true` when the tool returns content your site does not control, e.g. user-generated text or third-party API responses.
    *   **debugging**: (Optional, Chrome 156+) Set `true` for debugging and developer tooling, not end-user tasks. Defaults to `false`.
*   **Registration Options**:
    *   **signal**: (Optional) An `AbortSignal` that unregisters the tool when no longer needed.
    *   **exposedTo**: (Optional) Secure origins permitting listed document-tree documents to discover and execute the tool across frames.
*   **waitForToolsUntil(promise)**: (Optional, Chrome 160+) Tells browser agents to wait for `promise` to settle before reading page tools.
*   **Tool Discovery Options (`ModelContextGetToolOptions`)**:
    *   **fromOrigins**: (Optional) Secure origins to query in accessible frames. `getTools()` without `fromOrigins` queries same-origin documents only.
*   **outputSchema**: (Optional, Chrome 159+) JSON Schema object describing the `execute` return value. Add selectively to multi-field read/search tools, mutating actions returning updated state, and tools returning chaining IDs.
*   **Return Format**: `execute` returns any JSON-serializable value (object, array, string, number, boolean). Exception messages are not forwarded. Return actionable errors as structured payloads (e.g. `{ error: "..." }`) via the return value so the agent can read and act.
*   **Secure Context**: WebMCP requires HTTPS. All `exposedTo` and `fromOrigins` origins must also be potentially trustworthy.
*   **Deprecated/Removed**: `navigator.modelContext` (deprecated in Chromium 150), `unregisterTool()`, `provideContext()`, `clearContext()` are unsupported.

## Fallback strategies

`document.modelContext` has no native major-browser support yet. Use the WebMCP Imperative API with feature detection for compatibility.

```javascript
if ('modelContext' in document) {
  // Register tools
}
```

`'modelContext' in document` does not guarantee `waitForToolsUntil()`; call it with optional chaining. Tools still register without it, but agents may read them before registration completes.
