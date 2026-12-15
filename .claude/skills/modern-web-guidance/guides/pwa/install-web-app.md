# Installing web applications

Use the Web Install API to install a web application from the page. Installation always completes through browser-controlled consent UI; sites cannot silently install an app. Use `<install>` or `navigator.install()`.

## Choose which install approach to use: HTML element or JavaScript method

* `<install>` element:
  * Pros: browser-provided control gives a consistent, trustworthy experience; installing another app has no extra permission prompt before the confirmation dialog; no JavaScript required.
  * Cons: limited visual customization; anti-spam limits cap `<install>` elements per page, so `navigator.install()` fits large catalogs better.

* JavaScript `navigator.install()` method:
  * Pros: fully customizable installation UI; no browser limit on installation UI elements.
  * Cons: requires JavaScript; installing another app triggers an initial `web-app-installation` permission prompt before the confirmation dialog.

## Prepare the web app

The app needs a web app manifest with a stable `id` for identity separate from the launch URL. Link the manifest from the document to install the current app.

```html
<!-- The current document's manifest is used by the no-argument install APIs. -->
<link rel="manifest" href="/manifest.webmanifest">
```

```json
{
  "id": "/",
  "name": "Example application",
  "short_name": "Example",
  "start_url": "/",
  "display": "standalone",
  "icons": [
    {
      "src": "/icons/app-192.png",
      "sizes": "192x192",
      "type": "image/png"
    },
    {
      "src": "/icons/app-512.png",
      "sizes": "512x512",
      "type": "image/png"
    }
  ]
}
```

Keep the manifest URL stable. Current-document installation requires an `id` same-origin with the document. For another app by manifest URL, the manifest must be HTTPS-reachable without credentials or redirects (CORS headers not required), return a JSON MIME `Content-Type` (e.g. `application/manifest+json`), and share `start_url`'s origin.

## Use the HTML `<install>` element

The `<install>` element renders a user-agent-controlled button. Prefer it when the browser's standard label and presentation fit; the browser-owned control is trustworthy.

```html
<!-- No attributes installs the current document's linked web app. -->
<install></install>
```

To offer another web app (including cross-origin in a catalog or launcher), provide its manifest URL. The target `manifest` URL and `start_url` must share an origin, and the manifest must be reachable without credentials or redirects and return a JSON MIME `Content-Type`:

```html
<install manifest="https://app.example/manifest.webmanifest"></install>
```

Prefer an explicit, stable `id` in the target manifest. If it omits `id`, supply its computed manifest ID in `manifestid` so the browser verifies app identity:

```html
<install
  manifest="https://app.example/manifest.webmanifest"
  manifestid="https://app.example/"
></install>
```

When a manifest omits `id`, the browser resolves `start_url` against the manifest URL (not the installing page), dropping any fragment but keeping query parameters. For example, `https://app.example/catalog/manifest.webmanifest` with no `id` and `"start_url": "../launch?source=catalog"` computes `https://app.example/launch?source=catalog`. `manifestid` checks that identity; it does not override the manifest or keep identity stable if `start_url` changes.

`manifestid` can be absolute or relative. Relative values resolve against the installing document base URL and must match the target manifest's processed ID.

Do not imitate, overlay, or transform the browser-controlled element; its presentation and activation restrictions protect users from deceptive prompts.

### Handle installation success and errors

Listen for `installresult` to handle success and errors. Use `event.result` for the outcome:

* `"success"`: the app was installed, or the user approved an action (such as opening) for an already-installed app. Pages cannot distinguish these cases.
* `"aborted"`: the user canceled installation, or a browser condition prevented completion.
* `"invalid-data"`: the `manifest` or `manifestid` attribute values, manifest response, or required manifest fields are invalid.

```html
<install></install>
<p id="install-status" role="status"></p>

<script type="module">
  const installButton = document.querySelector("install");
  const installStatus = document.querySelector("#install-status");

  installButton.addEventListener("installresult", (event) => {
    switch (event.result) {
      case "success":
        installStatus.textContent = "The app was installed or opened.";
        break;
      case "aborted":
        installStatus.textContent =
          "Installation was canceled or could not complete.";
        break;
      case "invalid-data":
        installStatus.textContent =
          "Installation could not start because the app data is invalid.";
        break;
    }
  });
</script>
```

## Use the JavaScript `navigator.install()` method

Use `navigator.install()` in a secure context (HTTPS) for custom page UI. Keep the button hidden until a supported mechanism is available. Call `navigator.install()` directly from the click handler to retain transient user activation. Before hiding the button after success, move focus to the status message first (give it `tabindex="-1"`); hiding the focused button drops focus to the page start (WCAG 2.4.3 Focus Order).

```html
<button id="install-app" type="button" hidden>Install app</button>
<p id="install-status" role="status" tabindex="-1"></p>

<script type="module">
  const installButton = document.querySelector("#install-app");
  const installStatus = document.querySelector("#install-status");
  const supportsWebInstall =
    typeof Navigator.prototype.install === "function";

  if (supportsWebInstall) {
    installButton.hidden = false;
  }

  installButton.addEventListener("click", async () => {
    if (installButton.getAttribute("aria-disabled") === "true") {
      return;
    }
    // Use aria-disabled instead of disabled so activating the button does not drop focus.
    installButton.setAttribute("aria-disabled", "true");

    try {
      // MANDATORY: Call during the click handler; delayed calls lose user activation.
      await navigator.install();
      installStatus.textContent = "The app was installed or opened.";
      // Move focus off the button before hiding it, so focus isn't lost.
      installStatus.focus();
      installButton.hidden = true;
    } catch (error) {
      if (error.name === "AbortError") {
        // Cancellation is an expected user choice; keep the button available to retry.
        installStatus.textContent = "Installation was canceled or could not complete.";
      } else {
        installStatus.textContent = "Installation could not start.";
        // Surface invalid manifests and unexpected platform failures to developers.
        console.error(error);
      }
    } finally {
      installButton.removeAttribute("aria-disabled");
    }
  });
</script>
```

Calling `navigator.install()` with no arguments installs the current document's linked app and requires a manifest `id`.

To offer another app (including cross-origin, provided `manifest` and `start_url` share an origin and the manifest is served over HTTPS with a JSON MIME `Content-Type`), pass its manifest URL:

```js
await navigator.install({
  manifest: "https://app.example/manifest.webmanifest",
});
```

Prefer an explicit, stable `id` in the target manifest. If it omits `id`, also pass the computed manifest ID (`start_url` resolved against the manifest URL without fragments) so the browser verifies identity:

```js
await navigator.install({
  manifest: "https://app.example/manifest.webmanifest",
  manifestId: "https://app.example/",
});
```

`manifestId` can be absolute or relative. Relative values resolve against the installing document base URL and must match the target manifest's processed ID.

### Handle installation success and errors

`navigator.install()` returns a promise resolving when installation completes or the user approves an action (such as opening) for an already-installed app; pages cannot distinguish these cases.

The promise rejects with these errors if installation fails or is canceled:

* `AbortError`: the user aborted installation; permission was denied; the environment does not support installation; multiple concurrent installation attempts; a page navigation occurred during installation.
* `DataError`: missing linked manifest; invalid or unreachable manifest URL, redirect, or non-JSON `Content-Type`; missing required manifest fields; `start_url` not same-origin with `manifest`; missing `id` without `manifestId`; `manifestId` mismatch with the manifest's processed ID.
* `NotAllowedError`: missing transient user activation.
* `TypeError`: an options argument omits `manifest`, or `manifest` or `manifestId` is empty or cannot be parsed as a URL.
* `InvalidStateError`: the API was called from a detached document, subframe, or fenced frame.
* `SecurityError`: the `web-app-installation` Permissions Policy is disabled, or the document is sandboxed.

## Fallback strategies

The Web Install API is a progressive enhancement; browsers without either entry point still provide their own installation UI when supported.

### Web app manifest fallback

Browser support for Web app manifest: Limited availability.
Supported by: Chrome 53 (Aug 2016), Edge 79 (Jan 2020), Safari 17 (Sep 2023), and Safari iOS 15.4 (Mar 2022).
Unsupported in: Firefox.

Without web app manifests, browsers still show a normal website. Treat installation as an enhancement; do not block core functionality.

### `<install>` fallback

<install> is not natively supported by any major browser yet.

The `<install>` element supports fallback child content when the browser does not render its install button. Use it to link to a maintained installation help page if the product has one.

```html
<install>
  <!-- Rendered only when the browser does not provide the install control. -->
  <a href="/install-help">How to install this app</a>
</install>
```

If browser-specific instructions would be inaccurate or hard to maintain, leave the element empty; it renders no non-functional replacement in unsupported browsers.

For a custom install button, render it separately with `hidden` and reveal it only when `navigator.install()` is supported or a `beforeinstallprompt` event was captured. Never put an always-visible imitation of the browser-controlled button in fallback content.

### `navigator.install()` fallback

navigator.install() is not natively supported by any major browser yet.

When `navigator.install()` is unavailable, use the `beforeinstallprompt` event to install the current app. Unlike `navigator.install()`, this event cannot install a different app.

### `beforeinstallprompt` fallback

Browser support for beforeinstallprompt: Limited availability.
Supported by: Chrome 76 (Jul 2019) and Edge 79 (Jan 2020).
Unsupported in: Firefox and Safari.

Capture the event, prevent its automatic prompt, and show the custom install button only after the browser confirms prompting is possible. Use one click handler selecting `navigator.install()` when available, otherwise the captured event. The event is single-use: discard it before awaiting the user's choice and hide the button unless a new `beforeinstallprompt` fires, moving focus to the status message first.

```js
const installButton = document.querySelector("#install-app");
const installStatus = document.querySelector("#install-status");
const supportsWebInstall =
  typeof Navigator.prototype.install === "function";
let deferredInstallPrompt;

if (supportsWebInstall) {
  installButton.hidden = false;
}

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;

  // Prefer navigator.install() when both mechanisms are available.
  if (!supportsWebInstall) {
    installButton.hidden = false;
  }
});

installButton.addEventListener("click", async () => {
  if (installButton.getAttribute("aria-disabled") === "true") {
    return;
  }
  // Use aria-disabled instead of disabled so activating the button does not drop focus.
  installButton.setAttribute("aria-disabled", "true");

  try {
    if (supportsWebInstall) {
      // Call directly from this handler to preserve transient user activation.
      await navigator.install();
      installStatus.textContent = "The app was installed or opened.";
      installStatus.focus();
      installButton.hidden = true;
    } else if (deferredInstallPrompt) {
      // Save and clear the single-use event before awaiting the user's choice.
      const promptEvent = deferredInstallPrompt;
      deferredInstallPrompt = undefined;
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;

      installStatus.textContent =
        outcome === "accepted"
          ? "The app was installed."
          : "Installation canceled.";
      if (!deferredInstallPrompt) {
        installStatus.focus();
        installButton.hidden = true;
      }
    }
  } catch (error) {
    if (error.name === "AbortError") {
      // Cancellation is an expected user choice; keep the button available to retry.
      installStatus.textContent = "Installation was canceled or could not complete.";
    } else {
      installStatus.textContent = "Installation could not start.";
      console.error(error);
    }
  } finally {
    installButton.removeAttribute("aria-disabled");
  }
});
```

Do not show a non-functional install button in browsers supporting neither mechanism. Hiding it is graceful degradation; users keep browser installation affordances. Do not replace it with browser-specific instructions unless the product has a tested, maintained onboarding flow for those browsers.
