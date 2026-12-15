# WebMCP

WebMCP is a browser-native JavaScript API that exposes page functionality as structured "tools" to AI agents, browser assistants, and assistive technologies.

IMPORTANT: WebMCP is in Early Preview on Chromium browsers (Chrome, Edge). It needs Chromium `146.0.7672.0` or higher and the `#enable-webmcp-testing` flag.

**Crucial Distinction:** WebMCP runs entirely **client-side** in the browser tab. It is *not* a backend server and does *not* use HTTP, Server-Sent Events (SSE), or `stdio`. The page itself is the tool registry.

WebMCP **only supports Tools**, not the "Resources" or "Prompts" primitives of backend Model Context Protocol.

## Quick Overview

- **Imperative API**: Use `document.modelContext.registerTool()` for complex logic and dynamic interactions.
- **Declarative API**: Annotate standard HTML `<form>` elements with `toolname` and `tooldescription` to turn them into tools.
- **Frameworks (MANDATORY)**: React uses `useWebMCP` from `use-webmcp-tool`. Angular uses `provideExperimentalWebMcpTools` / `declareExperimentalWebMcpTool` from `@angular/core`. Vue uses `useWebMCP` from `@vueuse/core`. **DO NOT** call `registerTool()` from components.

## Best Practices

* **Naming and Semantics**: Use specific verbs describing exact behavior (e.g. `create-event` vs `start-event-creation-process`). Prefer positive descriptions to limitation lists.
* **Descriptions**: Say what the tool does and when to use it. Do not repeat parameter names, types, enum values, defaults, or limits: the agent gets them from the input schema (your `inputSchema`, or the form-built schema). Put details in the schema; explain a non-obvious value in that parameter description.
* **Schema Design**: Accept raw user input; avoid agent math. Give parameters specific types and explain option purposes.
* **Reliability**: Validate constraints in code, return descriptive errors for retries, handle rate limiting gracefully, and ensure the function returns *after* UI updates.
* **Tool Strategy**: Keep tools atomic, composable, and distinct. Do not force flow control ("Don't call B after A"); let the agent decide. Register/unregister dynamically by page context. Use `annotations: { readOnlyHint: true }` (after `execute`) for read-only tools.
* **Clean Up**: Use `AbortSignal` to unregister tools when pages transition or resources release, avoiding leaks and collisions. Do not use `unregisterTool`.
* **Web Development Best Practices**: Tools are client-side JavaScript in the tab. Follow web best practices: keep secrets off the client, access databases through secure API layers, and use Web Workers, WASM, or WebGPU for heavy compute.

### When to Discourage WebMCP
* **High-Risk Actions without Guardrails**: Avoid auto-submitting destructive or irreversible tools (e.g., deleting data) unless the UI requires manual confirmation outside agent control.
* **Hyper-Dynamic State**: Data changing faster than the agent reacts can cause stale context.

### Anti-Patterns & Warnings (DO NOT DO THIS)

* **Do not use backend transports.** WebMCP is for browser tabs, not Node.js processes.
* **Do not include Resources or Prompts.** The current WebMCP spec does not support them.
* **Do not ignore `inputSchema` structure.** Describe every parameter clearly to reduce agent hallucinations.
* **Do not use outside of a Secure Context (HTTPS).**

## Implementation Status

WebMCP is in early preview in Chromium browsers (Chrome, Edge):

* **Current Status**: Early preview.
* **Required Version**: Chromium `146.0.7672.0`+.
* **Activation**: Enable `chrome://flags/#enable-webmcp-testing` or `edge://flags/#enable-webmcp-testing`.
* **Specification**: Evolving [Draft Community Group specification](https://webmachinelearning.github.io/webmcp/); not yet standards-track recommendation.
