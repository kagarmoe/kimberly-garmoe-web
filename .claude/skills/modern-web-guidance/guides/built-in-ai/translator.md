# Translator

Translator API performs client-side text translation with built-in AI models in Chrome and Edge.

## Prerequisites & Requirements

### API Surface & Global Scope

- MANDATORY: Access Translator API only through global `Translator` interface (`window.Translator` / `self.Translator`).
- DO NOT use or check deprecated `window.ai.translator`.

### Browser Support

- Chrome: Version 138+ (Desktop only).
- Edge: Version 148+ (Desktop only).
- Not Supported: Mobile (Android/iOS), Firefox, Safari.

### Hardware Requirements

To run Gemini Nano and associated models, system needs:

- Operating System: Windows 10/11, macOS 13+, Linux, or ChromeOS (Chromebook
  Plus).
- Storage: At least 22 GB free on profile volume.
- Memory/CPU: 16 GB+ RAM and 4+ CPU cores.
- GPU: 4 GB+ VRAM (Mandatory for Prompt API with audio).
- Network: Required only for initial download of language packs/models.

## Implementation & Code Samples

### 1. Checking Availability & Model Management

Mandatory Options Passing: Pass identical options object with `sourceLanguage` and `targetLanguage` to both `Translator.availability(options)` and `Translator.create(options)`.

Recommended Progress Monitoring: Provide `monitor(m)` callback to `Translator.create()` and listen for `downloadprogress` so users see model download progress.

User Gesture Requirement: When `availability(options)` returns `'downloadable'` or `'downloading'`, `Translator.create()` triggers language pack download and strictly requires user gesture (such as button click) to prevent `NotAllowedError`.

`Translator.availability(options)` returns one of four statuses:

- `'available'`: language pair model is downloaded and ready for immediate translation.
- `'downloadable'`: Supported, but model needs download. User gesture is required to start `Translator.create()`.
- `'downloading'`: language pack is downloading. `Translator.create()` with user gesture attaches to download.
- `'unavailable'`: language pair or device is unsupported. Execute your fallback strategy.

```javascript
// Language pair options passed to both availability() and create()
const options = {
  sourceLanguage: 'es', // Example BCP 47 language code
  targetLanguage: 'fr', // Example BCP 47 language code
};

// 1. Check availability for the language pair
const availability = await Translator.availability(options);

if (availability === 'available') {
  // Model is ready immediately on device
  const translator = await Translator.create(options);
} else if (availability === 'downloadable' || availability === 'downloading') {
  // User gesture is strictly required before create() triggers or attaches to download
  document.getElementById('start-translation-btn').addEventListener('click', async () => {
    const translator = await Translator.create({
      ...options,
      monitor(m) {
        m.addEventListener('downloadprogress', (e) => {
          console.log(`Downloaded ${Math.round(e.loaded * 100)}%`);
        });
      },
    });
  });
} else if (availability === 'unavailable') {
  // Language pair or hardware unsupported; execute fallback
  console.warn('Translation model is unavailable on this device.');
}
```

### 2. Executing Translations

API supports static and streaming responses. Always include download progress monitoring when instantiating translator.

Standard Translation:

```javascript
// Default to including a progress monitor when creating translator
const translator = await Translator.create({
  sourceLanguage: 'en',
  targetLanguage: 'fr',
  monitor(m) {
    m.addEventListener('downloadprogress', (e) => {
      console.log(`Downloaded ${Math.round(e.loaded * 100)}%`);
    });
  },
});

const result = await translator.translate(
  'Where is the next bus stop, please?',
);
console.log(result);
// Output: "Où est le prochain arrêt de bus, s'il vous plaît ?"
```

Streaming Translation (for long text):

```javascript
const stream = translator.translateStreaming(longText);
for await (const chunk of stream) {
  console.log(chunk);
}
```

## Supported Languages

API supports wide range of BCP 47 language codes. Chrome's Translator API implementation supports:

- Ar: Arabic
- Bg: Bulgarian
- Bn: Bengali
- Cs: Czech
- Da: Danish
- De: German
- El: Greek
- En: English
- Es: Spanish
- Fi: Finnish
- Fr: French
- Hi: Hindi
- Hr: Croatian
- Hu: Hungarian
- Id: Indonesian
- It: Italian
- He: Hebrew
- Ja: Japanese
- Kn: Kannada
- Ko: Korean
- Lt: Lithuanian
- Mr: Marathi
- Nl: Dutch
- No: Norwegian
- Pl: Polish
- Pt: Portuguese
- Ro: Romanian
- Ru: Russian
- Sk: Slovak
- Sl: Slovenian
- Sv: Swedish
- Ta: Tamil
- Te: Telugu
- Th: Thai
- Tr: Turkish
- Uk: Ukrainian
- Vi: Vietnamese
- Zh: Chinese
- Zh-Hant: Chinese (Traditional)

## Accessibility considerations

MANDATORY: Apply `lang` attribute to container element for translated content, and match its value to BCP 47 language code for target language, for example `lang="es"` for Spanish.

## Security & Performance

- Permissions Policy: Cross-origin iframes require explicit permission.

  ```html
  <iframe src="https://example.com/" allow="translator"></iframe>
  ```

- Web Workers: Currently not supported due to Permission Policy
  Complexities.
- Privacy: No data is sent to Google servers during translation
  Once model is downloaded.

## Fallback Strategy

Browser support for Translator: Limited availability.
Supported by: Chrome 138 (Jun 2025) and Edge 148 (May 2026).
Unsupported in: Firefox and Safari.

Before use, check whether `Translator` exists in global scope:

```javascript
if ('Translator' in self) {
  // The Translator API is supported.
} else {
  // Execute fallback strategy (do not fall back to window.ai.translator).
}
```

If `Translator` API is unsupported or availability checks return `'unavailable'`, fall back gracefully.

Recommended options:

1. Remote API Fallback: Redirect translation to server endpoint or cloud API (such as Vertex AI Gemini API).
2. Graceful Degradation: Visually disable translation controls or buttons and show user-friendly note (e.g., `"Client-side translation is currently unsupported in this browser"`). Do not allow unhandled exceptions.
3. Polyfill Fallback: Use community polyfills like `built-in-ai-task-apis-polyfills` or `prompt-api-polyfill` to emulate API surface with remote services.

> Privacy and Cost Implications: These polyfills may proxy requests to remote servers (such as Gemini API over cloud), though local processing is also option. Remote processing completely nullifies on-device privacy guarantees of native Built-in AI APIs and often incurs server-side API usage costs.

## Verifying the implementation

With browser automation or inspection tools, check integration in live browser. Tell developer what you checked and which browser setup you used.

Pick test browser from Baseline status in Fallback section above, which lists browsers shipping this API. Default automation setups can block on-device AI, so `availability()` can report `unavailable` regardless of page code. Set up browser before testing:

- Chrome (including Chrome for Testing): Launch with `--enable-features=OptimizationHints,OnDeviceAiDefaultEnabled` and `--optimization-guide-performance-class=5`. With `chrome-devtools-mcp`, pass each flag with `--chrome-arg`. Puppeteer-based tools pass `--disable-features=OptimizationHints` by default; Chrome for Testing and non-Stable channels turn off on-device AI in new profiles.
- Microsoft Edge (version 158 or later): Use dedicated automation profile. Open `edge://flags`, enable flag for each API you test (e.g. Prompt API or Summarizer API), and restart. In Canary, Dev, and Beta, one flag also enables On-device AI. `Translator` and `LanguageDetector` need no flag. Launch Edge with that profile; with `chrome-devtools-mcp`, set `--executablePath` to Edge binary and `--userDataDir` to profile directory. `edge://on-device-internals` must report device performance class Medium or higher.
- Both browsers: Keep persistent user data directory (e.g., do not use `chrome-devtools-mcp --isolated`). Fresh directory has no model, so every run downloads several GB. If `availability()` is unexpected, check `chrome://on-device-internals` or `edge://on-device-internals`.

Then verify:

1. Availability and user-activation states (`downloadable`, `downloading`, `unavailable`): Exercise each state from `availability()` with same options as `create()`. For `downloadable` and `downloading`, confirm `create()` runs only from user gesture (otherwise it rejects with `NotAllowedError`) and page shows clear status UI. For `unavailable`, confirm page disables feature or falls back without unhandled exceptions.
2. Download progress (`downloadprogress`): Confirm `create()` registers `monitor(m)` listener for `downloadprogress`, updates visible progress UI (such as `<progress>` element) from `e.loaded`, and announces readiness in polite live region.
3. Missing-API fallback: Simulate unsupported browser with pre-navigation init script deleting global (e.g. `delete self.Summarizer`), reload, and confirm `'Summarizer' in self` guard activates fallback with no console errors.

### Translator checks

- Language pairs: Call `Translator.availability({ sourceLanguage, targetLanguage })` with same pair as `Translator.create()`, and confirm unsupported pairs returning `unavailable` switch to fallback UI. In Chrome, language packs come through component updater, not `OptimizationHints`, so supported pairs can report `downloadable` even without Chrome launch flags.
- No legacy API: Confirm fallback path does not reference deprecated `window.ai.translator`.
- Input budget and output language: Check large passages against `translator.inputQuota` with `translator.measureInputUsage()` (chunk long text or use `translateStreaming()` when needed), handle `QuotaExceededError` rejections, and confirm translated output container carries target BCP 47 `lang` attribute.
