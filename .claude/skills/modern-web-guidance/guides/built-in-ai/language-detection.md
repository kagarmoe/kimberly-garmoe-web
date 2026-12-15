# Language Detection

The **Language Detector API** is a client-side API that identifies a text string's language locally in the browser for privacy, without heavy libraries or server calls.

## Key Use Cases

- Translation Prep: Identify source language before sending text to a translator.
- Safety & Filtering: Load specific models for tasks like toxicity detection.
- Accessibility: Label content with the correct `lang` attribute for screen readers.
- UI Localization: Adjust application interfaces based on the user's input language.

## Hardware & System Requirements

- OS: Windows 10/11, macOS 13+, Linux, or Chromebook Plus.
- Storage: 22 GB free space (model is removed if space drops below 10 GB).
- RAM/CPU: 16 GB RAM and 4+ CPU cores.
- VRAM: 4 GB+ if using a GPU.

## Implementation Guide

### 1. Model Management & User Activation

Check model availability before instantiating the detector or triggering download.

**MANDATORY:** Instantiating the detector or triggering a model download with `LanguageDetector.create()` **MUST** come from a user gesture (e.g., click) to prevent `NotAllowedError` when the model is `downloadable` or `downloading`.

```javascript
// Check if the model is available or downloadable
const availability = await LanguageDetector.availability();

if (availability !== 'unavailable') {
  button.addEventListener('click', async () => {
    const detector = await LanguageDetector.create({
      monitor(m) {
        m.addEventListener('downloadprogress', (e) => {
          console.log(`Downloaded ${e.loaded * 100}%`);
        });
      },
    });
  });
}
```

### 2. Running Detection

The API returns a ranked language list with confidence scores from `0.0` to `1.0`.

```javascript
const someUserText = 'Hallo und herzlich willkommen!';
const results = await detector.detect(someUserText);

for (const result of results) {
  // result.detectedLanguage (e.g., 'de')
  // result.confidence (e.g., 0.999)
  console.log(result.detectedLanguage, result.confidence);
}
```

Avoid very short phrases or single words; accuracy drops significantly.

## Security and Environment

- Iframes: Cross-origin iframes require an explicit Permissions Policy to access the API.

  ```html
  <iframe
    src="https://cross-origin.example.com/"
    allow="language-detector"
  ></iframe>
  ```

- Web Workers: The API is not currently available in Web Workers due to Permission Policy complexities.
- Privacy: No data goes to Google or third parties during detection.

## Fallback Strategy

Language detector: Limited availability.
Supported: Chrome 138 (Jun 2025) and Edge 148 (May 2026).
Unsupported: Firefox and Safari.

Before use, check for `LanguageDetector` in the global scope:

```javascript
if ('LanguageDetector' in self) {
  // The Language Detector API is supported.
} else {
  // Execute fallback strategy
}
```

If `LanguageDetector` is unsupported or availability returns `'unavailable'`, fall back gracefully:

1. **Remote API Fallback**: Send the detection request to a server endpoint or cloud API (e.g., Vertex AI Gemini API) to identify the language.
2. **Graceful Degradation**: Disable detection controls and tell the user client-side detection is unsupported in this browser, preventing unhandled exceptions or crashes.

## Verifying the implementation

With browser automation or inspection tools, check the integration live. Report what you checked and the browser setup used.

Pick a test browser from Fallback Baseline status above. Default automation can block on-device AI, so `availability()` may report `unavailable` regardless of page code; set up the browser first:

- **Chrome (including Chrome for Testing):** Launch with `--enable-features=OptimizationHints,OnDeviceAiDefaultEnabled` and `--optimization-guide-performance-class=5`. With `chrome-devtools-mcp`, pass each flag via `--chrome-arg`. Puppeteer tools pass `--disable-features=OptimizationHints` by default; Chrome for Testing and non-Stable channels disable on-device AI in new profiles.
- **Microsoft Edge (version 158+):** Use a dedicated automation profile: open `edge://flags`, enable the flag for each API under test (e.g., **Prompt API**, **Summarizer API**), and restart. In Canary, Dev, and Beta, one flag also enables **On-device AI**. `Translator` and `LanguageDetector` need no flag. Launch Edge with that profile; with `chrome-devtools-mcp`, set `--executablePath` to the Edge binary and `--userDataDir` to the profile directory. `edge://on-device-internals` must report device class **Medium** or higher.
- **Both browsers:** Keep a persistent user data directory (e.g., not `chrome-devtools-mcp --isolated`); a fresh directory lacks the model and re-downloads several GB each run. If `availability()` is unexpected, check `chrome://on-device-internals` or `edge://on-device-internals`.

Then verify:

1. **Availability and user-activation states (`downloadable`, `downloading`, `unavailable`):** Exercise each `availability()` state with the same options as `create()`. For `downloadable`/`downloading`, confirm `create()` runs only from a user gesture (else `NotAllowedError`) and shows clear status UI. For `unavailable`, confirm the page disables or falls back without unhandled exceptions.
2. **Download progress (`downloadprogress`):** Confirm `create()` registers a `monitor(m)` listener for `downloadprogress`, updates visible progress UI (e.g., `<progress>`) from `e.loaded`, and announces readiness in a polite live region.
3. **Missing-API fallback:** Simulate an unsupported browser with a pre-navigation script deleting the global (e.g., `delete self.Summarizer`), reload, and confirm the `'Summarizer' in self` guard activates fallback with no console errors.

### Language Detector checks

- **Input budget and confidence:** Check `detector.inputQuota` and `detector.measureInputUsage()` on large inputs so `QuotaExceededError` is avoided or caught. Confirm short or single-word low-`confidence` inputs do not mislabel content or set an inaccurate `lang` attribute.
