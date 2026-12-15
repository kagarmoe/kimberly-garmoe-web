# IME-safe enter-to-submit

Many chat interfaces submit a message when the user presses the `Enter` key in a `<textarea>`.

This works for Latin keyboard input (e.g. English), but breaks for Input Method Editor (IME) text in Japanese, Chinese, or Korean.

Here the `Enter`/`Return` key confirms the current conversion candidate. If custom JavaScript listens for `keydown` on `Enter` and submits immediately, it sends text while still converting, resulting in incomplete or incorrect messages.

The composition check applies to any custom `keydown` handler acting on `Enter`, not only multiline `<textarea>` fields. Single-line `<input>` fields with custom `Enter` handling, such as search/find bars, inline rename, modal fields, and command palettes, receive the same IME-confirming `Enter` keydown with `isComposing` set to `true`. Native `<form>` implicit submission from an `<input>` with no custom `Enter` handler needs no handling: browsers suppress it when the IME consumes the `Enter` keystroke in a `<textarea>`.

## Implementation strategy

For `<textarea>` or `<input>` with custom enter-to-submit, check the native `isComposing` property of the `KeyboardEvent` before submitting. Also call `event.preventDefault()`: default `Enter` inserts a newline in `<textarea>` and triggers implicit submission in `<form>` `<input>`, causing a second submit.

```html
<form id="chat-form">
  <label for="chat-input" class="visually-hidden">Message</label>
  <textarea id="chat-input" placeholder="Type a message..."></textarea>
  <button type="submit" id="send-button">Send</button>
</form>
```

```js
const textarea = document.getElementById('chat-input');
const form = document.getElementById('chat-form');

textarea.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    // Prevent the default action (newline in a textarea, implicit form submission in an input)
    event.preventDefault();

    // If the user is composing text, return early.
    if (event.isComposing) {
      return;
    }

    form.requestSubmit();
  }
});
```

For single-line `<input>`, omit the `!event.shiftKey` condition, which exists because `Shift+Enter` inserts a newline in `<textarea>`.

Note: Other custom submission shortcuts (such as `Cmd+Enter` or `Ctrl+Enter`) do not conflict with IME confirmation of `Enter` and need no IME safety checks.

## Accessibility and testing

1. **Explicit submit button**: Always include `<button type="submit">`. Keyboard shortcuts are helpers; they must not replace native form submit paths.
2. **Accessible inputs**: Ensure all `<input>` and `<textarea>` elements are programmatically associated with `<label>` using matching `id` and `for`.

## Fallback strategies

Browser support for api.KeyboardEvent.isComposing capability: Limited availability.
Supported by: Chrome 56 (Jan 2017), Edge 79 (Jan 2020), and Firefox 31 (Jul 2014).
Unsupported in: Safari.

In recent Safari versions, event-ordering bug WebKit bug 165004 delivered `compositionend` before the confirming `Enter` `keydown`, despite the opposite dispatch order. By then `event.isComposing` was reset to `false`, so the standard check failed.

For cross-browser compatibility with older Safari versions and other platforms, use one of these fallbacks:

### Strategy 1: Add a `keyCode === 229` check (recommended)

During IME composition, browsers report `keyCode: 229` (`VK_PROCESSKEY`) instead of `13` on `keydown`, while setting `event.key === 'Enter'` on the confirming keystroke. Pair `event.isComposing` with `event.keyCode === 229` to catch Safari's out-of-order confirming keydown. Legacy `event.keyCode === 13` handlers are already immune; migrating to `event.key === 'Enter'` without `event.isComposing` and `event.keyCode === 229` introduces premature submission. Because this check sits under `event.key === 'Enter'`, it is safe from mobile virtual keyboards that use `229` for normal entry.

```js
textarea.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();

    // Block submission if composing natively or if keyCode is 229
    if (event.isComposing || event.keyCode === 229) {
      return;
    }

    form.requestSubmit();
  }
});
```

### Strategy 2: The `event.timeStamp` window workaround (alternative)

If a codebase forbids deprecated APIs like `keyCode`, or the `229` check has known issues in target environments, track the event dispatch timestamp instead.

Safari dispatches confirming `Enter` keydown very close to `compositionend` (often within 5ms, sometimes slightly *earlier* due to handler order inversion). The time difference is reliable with unlikely false positives on mobile keyboards.

```js
let lastCompositionEndAt = null;

textarea.addEventListener('compositionend', (event) => {
  // IMPORTANT: Always use event.timeStamp, not Date.now() or performance.now().
  // Handler-time measurements are vulnerable to drift when the main thread is blocked.
  lastCompositionEndAt = event.timeStamp;
});

textarea.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();

    if (event.isComposing) {
      return;
    }

    // Block submission if the event occurs within a 50ms window of composition ending.
    // Math.abs handles Safari's inverted event delivery timing bug.
    if (
      lastCompositionEndAt !== null &&
      Math.abs(event.timeStamp - lastCompositionEndAt) < 50
    ) {
      return;
    }

    form.requestSubmit();
  }
});
```
