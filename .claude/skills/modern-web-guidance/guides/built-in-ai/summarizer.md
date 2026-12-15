# Summarizer

The **Summarizer API** offers local, AI-powered text distillation in the browser with **Gemini Nano in Chrome or Phi in Edge**, supporting key points, headlines, TL;DRs, and other formats on-device for privacy.

---

## Getting Started

The Summarizer API is available in **Chrome and Edge 138** and requires a one-time model download of Gemini Nano or Phi (respectively).

### Hardware & Software Requirements

- OS: Windows 10/11, macOS 13+, Linux, or ChromeOS (Chromebook Plus).
- Storage: 22GB free space for the profile volume.
- RAM/CPU: 16GB+ RAM and 4+ CPU cores.
- VRAM: 4GB+ (if using GPU).

### Model Download and Availability

Check whether the model is ready, needs downloading, or is unavailable.

**Mandatory Options Passing:** Pass the identical options object to `Summarizer.availability(options)` and `Summarizer.create(options)`. Do NOT use the deprecated `window.ai.summarizer` API surface.

**Mandatory Progress Monitoring:** Monitor model download progress: pass a `monitor(m)` callback to `Summarizer.create()` and add a `downloadprogress` listener.

**User Gesture Requirement:** When `availability` is `'downloadable'` or `'downloading'`, starting the download via `Summarizer.create()` requires a user gesture (e.g., click). Put the call inside an event listener to prevent `NotAllowedError`.

```javascript
const options = {
  type: 'key-points',
  format: 'plain-text',
  length: 'medium'
};

const availability = await Summarizer.availability(options);

if (availability === 'available') {
  const summarizer = await Summarizer.create(options);
  // Ready to use immediately
} else if (availability === 'downloadable') {
  // A user gesture is strictly required to start the download
  document.getElementById('start-download-btn').addEventListener('click', async () => {
    const summarizer = await Summarizer.create({
      ...options,
      monitor(m) {
        m.addEventListener('downloadprogress', (e) => {
          console.log(`Downloaded ${Math.round((e.loaded / e.total) * 100)}%`);
        });
      },
    });
  });
}
```

## API Functions & Configuration

When you create a summarizer with `Summarizer.create(options)`, you can customize output:

| Parameter    | Options                                    | Description                             |
| :----------- | :----------------------------------------- | :-------------------------------------- |
| `type`       | `key-points`, `tldr`, `teaser`, `headline` | Defines the summary strategy.           |
| `format`     | `markdown`, `plain-text`                   | Output syntax style.                    |
| `length`     | `short`, `medium`, `long`                  | Target length (e.g., 1 vs 5 sentences). |
| `preference` | `auto`, `speed`, `capability`              | Balances latency vs. quality.           |

### Example Configuration

```javascript
const options = {
  sharedContext: 'This is a scientific article',
  type: 'key-points',
  format: 'markdown',
  length: 'medium',
};

if (navigator.userActivation.isActive) {
  const summarizer = await Summarizer.create(options);
}
```

### Language Support

Specify expected languages to ensure the browser handles the summary request.

```javascript
const summarizer = await Summarizer.create({
  type: 'key-points',
  expectedInputLanguages: ['en', 'ja'],
  outputLanguage: 'es',
});
```

**MANDATORY:** If output language differs from page language, **MUST** set the `lang` attribute on the summary container to the BCP 47 language code in `outputLanguage`.

## Summarization Methods

### 1. Batch Summarization

Processes the entire text at once and returns the result.

```javascript
const longText = document.querySelector('article').innerText;
const summary = await summarizer.summarize(longText, {
  context: 'This article is intended for a tech-savvy audience.',
});
console.log(summary);
```

### 2. Stream Summarization

Returns results in real time as the model generates them for a more responsive UI.

```javascript
const stream = summarizer.summarizeStreaming(longText);
for await (const chunk of stream) {
  console.log(chunk);
}
```

## Security and Permissions

- Data Privacy: No data goes to Google; processing is local on-device.
- Cross-Origin: Grant iframe access with Permission Policy.

  ```html
  <iframe src="https://example.com/" allow="summarizer"></iframe>
  ```

- Web Workers: Currently not supported.

## Fallback Strategy

Summarizer: Limited availability.
Supported: Chrome 138 (Jun 2025) and Edge 138 (Jun 2025).
Unsupported: Firefox and Safari.

Before initializing or querying availability, check for `Summarizer` API support:

```javascript
if ('Summarizer' in self) {
  // The Summarizer API is supported.
} else {
  // Execute fallback strategy
}
```

If the `Summarizer` API is unsupported or availability returns `'unavailable'`, fall back gracefully.

Recommended options:

1. **Remote API Fallback**: Send the request to a server endpoint or remote API (e.g., Vertex AI Gemini API) so users still get summaries.
2. **Graceful Degradation**: Visually disable summarization controls, or hide the button and show a friendly message (e.g., `"Local summarization is currently unsupported in this browser"`). Prevent generic unhandled runtime exceptions.
3. **Polyfill Fallback**: Use community polyfills like `built-in-ai-task-apis-polyfills` or `prompt-api-polyfill` to emulate the API with cloud models or local on-device inference.

> **Privacy and Cost Implications:** These polyfills may proxy requests to remote servers (e.g., Gemini API), nullifying native Built-in AI on-device privacy guarantees and incurring server-side usage costs.

## Verifying the implementation

With browser automation or inspection tools, check the integration in a live browser. Report what you checked and the browser setup used.

Pick a test browser from the Fallback Baseline status above (browsers shipping this API). Default automation can block on-device AI, so `availability()` may report `unavailable` regardless of page code. Set up the browser before testing:

- **Chrome (including Chrome for Testing):** Launch with `--enable-features=OptimizationHints,OnDeviceAiDefaultEnabled` and `--optimization-guide-performance-class=5`. With `chrome-devtools-mcp`, pass each flag via `--chrome-arg`. Puppeteer tools pass `--disable-features=OptimizationHints` by default; Chrome for Testing and non-Stable channels disable on-device AI in new profiles.
- **Microsoft Edge (version 158+):** Use a dedicated automation profile: open `edge://flags`, enable the flag for each API under test (e.g., **Prompt API**, **Summarizer API**), and restart. In Canary, Dev, and Beta, one flag also enables **On-device AI**. `Translator` and `LanguageDetector` need no flag. Launch Edge with that profile; with `chrome-devtools-mcp`, set `--executablePath` to the Edge binary and `--userDataDir` to the profile directory. `edge://on-device-internals` must report device class **Medium** or higher.
- **Both browsers:** Keep a persistent user data directory (e.g., not `chrome-devtools-mcp --isolated`); a fresh directory has no model and re-downloads several GB each run. If `availability()` is unexpected, check `chrome://on-device-internals` or `edge://on-device-internals`.

Then verify:

1. **Availability and user-activation states (`downloadable`, `downloading`, `unavailable`):** Exercise each `availability()` state with the same options as `create()`. For `downloadable`/`downloading`, confirm `create()` runs only from a user gesture (else `NotAllowedError`) and shows clear status UI. For `unavailable`, confirm the page disables or falls back without unhandled exceptions.
2. **Download progress (`downloadprogress`):** Confirm `create()` registers a `monitor(m)` listener for `downloadprogress`, updates visible progress UI (e.g., `<progress>`) from `e.loaded`, and announces readiness in a polite live region.
3. **Missing-API fallback:** Simulate an unsupported browser with a pre-navigation script deleting the global (e.g., `delete self.Summarizer`), reload, and confirm the `'Summarizer' in self` guard activates fallback with no console errors.

### Summarizer checks

- **Input budget and output language:** Check `summarizer.inputQuota` and `summarizer.measureInputUsage()` on long articles. Confirm inputs over `inputQuota` are chunked, truncated, or rejected with a clear message on `QuotaExceededError`, and that the summary container sets `lang` when `outputLanguage` differs from page language.
