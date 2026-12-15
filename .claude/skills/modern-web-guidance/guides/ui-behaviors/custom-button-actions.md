# Custom Button Actions
The Invoker Commands API lets buttons trigger target element actions declaratively with HTML attributes, reducing manual event listeners and decoupling UI from implementation details.
For custom actions, define your own command names and prefix them with `--` to avoid collisions with future built-in browser commands.

## Implementation steps

1.  Define the target element: Identify the responding element; if it lacks a unique `id`, add one.
2.  Configure the invoker button: Use `commandfor` to point to the target `id`, and `command` for the custom command name (prefixed with `--`).
3.  Handle the command event: Attach a `command` listener directly on the target element. The event has `command` and `target` properties (the element identified by `commandfor`).
4.  Handle aria states: Custom commands have no inherent semantics. Handle states like `aria-pressed` or `aria-expanded`.

## Example: Custom Animation Controls

```html
<!-- The target element that will respond to custom commands -->
<div id="action-target" class="target">
  Action Target
</div>

<!-- Buttons declaratively linked to the target element -->
<!-- Each button sends a unique custom command starting with '--' -->
<button commandfor="action-target" command="--spin">
  Spin
</button>

<button commandfor="action-target" command="--grow">
  Grow
</button>

<button commandfor="action-target" command="--reset">
  Reset All
</button>

<script>
  // 1. **Optional:** Define a registry of requested actions for cleaner logic
const commandRegistry = {
  '--spin': (target, source) => {
    const isSpun = target.classList.toggle('is-spun');
    // Set ARIA states, as custom commands have no inherent semantics.
    source?.setAttribute('aria-pressed', isSpun);
  },
  '--grow': (target, source) => {
    const isGrown = target.classList.toggle('is-grown');
    source?.setAttribute('aria-pressed', isGrown);
  },
  '--reset': (target) => {
    target.classList.remove('is-spun', 'is-grown');
    // Reset all associated buttons' ARIA states
    document.querySelectorAll(`button[commandfor="${target.id}"]`).forEach(btn => {
      btn.setAttribute('aria-pressed', 'false');
    });
  },
};

  // 2. **Mandatory:** Listen for the 'command' event directly on the target element
  // (This is necessary because the native 'command' event does not bubble)
  document.getElementById('action-target').addEventListener('command', (event) => {
    const command = event.command;
    const target = event.target;
    const source = event.source; // event.source refers to the triggering button
    const action = commandRegistry[command];

    if (action) {
      action(target, source);
    }
  });
</script>
```

## Key constraints

*   Prefix custom commands: MANDATORY: All custom command names must start with `--` (e.g., `command="--my-action"`).
*   Targeting: `commandfor` must match the `id` of an element in the same tree as the button (same document or shadow root).
*   No bubbling: The `command` event doesn't bubble. With multiple possible targets, add `{ capture: true }` to the handler and listen on an ancestor.
*   Shadow roots: If the target may be in a shadow root, use `event.composedPath()[0]` instead of `event.target`.
*   Accessibility: Custom commands have no inherent semantics; apply states explicitly.

## Accessibility considerations

* If the button displays additional content, use `aria-expanded`: `aria-expanded="false"` by default, and `aria-expanded="true"` when the content displays
* If the button controls an interaction (e.g., play/pause or mute/unmute toggle buttons), use `aria-pressed`: `aria-pressed="false"` when inactive, and `aria-pressed="true"` when active
* If the button opens an element with role `menu`, `listbox`, `tree`, `grid`, or `dialog`, the control needs `aria-haspopup` set to the opened element's role
* If the button becomes disabled on activation, use `aria-disabled="true"` instead of `disabled`, so focus isn't lost

## Fallback strategies

Invoker commands: Newly available since 2025-12-12.
Supported by: Chrome 135 (Apr 2025), Edge 135 (Apr 2025), Firefox 144 (Oct 2025), and Safari 26.2 (Dec 2025).

If the Invoker Commands API is unsupported, `command` doesn't fire. For full modern browser support, use the invokers-polyfill from https://github.com/keithamus/invokers-polyfill via `npm install` or CDN.

This polyfill fully supports custom actions (starting with `--`) and dispatches `command` events exactly like the native API.

### Dynamic Import (Performance Optimization)

Load the polyfill only when native support is missing, saving bandwidth and script execution for modern browser users.

NOTE: This polyfill doesn't manage ARIA states (like `aria-pressed` or `aria-expanded`) for custom commands. Synchronize these states manually in your event listener for accessibility.

#### Conditionally load the Invoker Commands polyfill

```javascript
// 1. Conditionally load the polyfill
const hasNativeSupport = 'commandForElement' in HTMLButtonElement.prototype;

if (!hasNativeSupport) {
  // Wrap in an async IIFE to avoid top-level await issues in older browsers
  (async () => {
    try {
      await import('https://esm.run/invokers-polyfill');
    } catch (err) {
      console.error('Error loading fallback:', err);
    }
  })();
}
```

#### Manually manage ARIA states in your listener

```javascript
// 2. Manually manage ARIA states in your listener
document.getElementById('action-target').addEventListener('command', (event) => {
  const command = event.command;
  const target = event.target;
  const source = event.source; // The button that triggered the command

  if (command === '--spin') {
    const isSpun = target.classList.toggle('is-spun');
    
    // Polyfill tip: Manually update ARIA to match the new state
    source?.setAttribute('aria-pressed', isSpun);
  }
});
```

### Manual fallback (Traditional pattern)

Without a polyfill, combine event delegation to dispatch events with a command registry to handle actions—a common JavaScript pattern that remains efficient and scalable.

```javascript
// 1. **Optional:** Define a registry of requested actions for cleaner logic
const commandRegistry = {
  '--spin': (target) => target.classList.toggle('is-spun'),
  '--grow': (target) => target.classList.toggle('is-grown'),
  '--reset': (target) => target.classList.remove('is-spun', 'is-grown'),
};

// 2. If CommandEvent doesn't exist, we assume no native support and provide the fallback
if (!globalThis.CommandEvent) {
  globalThis.CommandEvent = class CommandEvent extends Event {
    constructor(type, { source, command, ...options } = {}) {
      super(type, options);
      this.source = source;
      this.command = command;
    }
  }

// 3. The fallback: Dispatch events manually if native support is missing
  document.addEventListener('click', (event) => {
    // Respect handlers that already canceled the button's activation.
    if (event.defaultPrevented) return;
    const button = event.composedPath().find((el) => el.matches?.("button[commandfor]"));
    if (!button) return;

    // Resolve within the button's tree, since IDs can repeat across shadow roots.
    const target = button.getRootNode().getElementById(button.getAttribute('commandfor'));
    const command = button.getAttribute('command');

    if (target && command) {
      target.dispatchEvent(new CommandEvent('command', { 
        command, 
        source: button,
      }));
    }
  });
}

// 4. **Mandatory:** Register the unified listener directly on the target element
document.getElementById('action-target').addEventListener('command', (event) => {
  const command = event.command;
  const target = event.target;
  const action = commandRegistry[command];

  if (action) {
    action(target);
  }
 });
```
