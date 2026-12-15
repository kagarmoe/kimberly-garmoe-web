# Expose canvas content to browser features

Regular `<canvas>` content isn't exposed to screen readers, indexing, translation, assistive tools, find-in-page, or print. `HTML in canvas` renders real DOM directly in a canvas. The `<canvas>` `content="drawable"` attribute lays out descendant HTML; `drawable` marks elements renderable in the canvas rendering context. Use it for styled canvas text, browser-feature exposure (accessibility, translation, find-in-page), and 2D/3D HTML effects.

## How to implement

1. Check HTML-in-Canvas support:

```js
if ('content' in HTMLCanvasElement.prototype) {
  // Use HTML in Canvas API
} else {
  // Use fallback strategy
}
```

2. Add `content="drawable"` to the `<canvas>` HTML element.
3. Place HTML content inside `<canvas>` and add `drawable` to every element you draw. A `drawable` element captures its subtree, except nested `drawable` descendants.

```html
<canvas id="canvas" content="drawable">
  <div id="html-content" drawable></div>
</canvas>
```

4. Scale the canvas grid to the device scale factor to prevent blurriness:

```js
const observer = new ResizeObserver(([entry]) => {
  const dpc = entry.devicePixelContentBoxSize;
  canvas.width = dpc
    ? dpc[0].inlineSize
    : Math.round(entry.contentRect.width * window.devicePixelRatio);
  canvas.height = dpc
    ? dpc[0].blockSize
    : Math.round(entry.contentRect.height * window.devicePixelRatio);
});

const supportsDevicePixelContentBox =
  typeof ResizeObserverEntry !== "undefined" &&
  "devicePixelContentBoxSize" in ResizeObserverEntry.prototype;
const options = supportsDevicePixelContentBox
  ? { box: "device-pixel-content-box" }
  : {};
observer.observe(canvas, options);
```

5. Render HTML content to the canvas in a `canvas.onpaint` event handler. Draw an element only after the canvas paints it. Call `canvas.requestPaint()` to request a `paint` event.

- In 2D context, use `drawElementImage` to draw the last snapshot of a `drawable` element and subtree from its border box, before CSS transforms:

```js
canvas.onpaint = () => {
  ctx.reset();
  // Draw the form element at x:0, y:0
  ctx.drawElementImage(form_element, 0, 0);
};
```

- In WebGL and WebGPU, copy the element into a texture sized from `canvas.captureElementImage(element)`. Its `width` and `height` are canvas grid (backing store) pixels; round them up with `Math.ceil()`. `captureElementImage()` throws if the element has no paint record yet: call `requestPaint()` and retry on the next `paint` event.

```js
// Returns the element's size in canvas grid pixels, or null if the element
// has no paint record yet.
function getElementImageSize(canvas, element) {
  let elementImage;
  try {
    elementImage = canvas.captureElementImage(element);
  } catch (err) {
    canvas.requestPaint(); // No paint record yet: retry on the next paint event.
    return null;
  }
  const width = Math.ceil(elementImage.width);
  const height = Math.ceil(elementImage.height);
  elementImage.close();
  return width > 0 && height > 0 ? { width, height } : null;
}
```

- In WebGL context, pre-allocate texture backing with `texImage2D`. Snippets use WebGL 2 (`canvas.getContext("webgl2")`). Call `texImage2D()` with `null` instead of pixels to reserve GPU memory of that size and format without upload. Rules:
  - Size the texture from `captureElementImage()`, as above.
  - Allocate level 0 only on first upload or size change; reallocating clears the texture. Use mutable storage; immutable `texStorage2D()` can't resize on element size change.

```js
// Binds the texture, and allocates its storage on the first upload, and when
// the element size changes. `state` stores the allocated size.
function allocateElementTexture(gl, texture, state, width, height) {
  gl.bindTexture(gl.TEXTURE_2D, texture);
  if (state.width === width && state.height === height) return;

  gl.texImage2D(
    gl.TEXTURE_2D,
    0,                // Mipmap level
    gl.RGBA8,         // Internal format: 8 bits per RGBA channel
    width,            // Size in canvas grid pixels
    height,
    0,                // Border: must be 0
    gl.RGBA,          // Format and type that match RGBA8
    gl.UNSIGNED_BYTE,
    null              // null reserves GPU memory without uploading pixels
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  state.width = width;
  state.height = height;
}

const texture = gl.createTexture();
const textureState = { width: 0, height: 0 };
```

- Then, in WebGL context, render HTML content to the texture with `texElementSubImage2D`. Rules:
  - Pass `{ width, height }` in the config so the copy fills the allocated texture regardless of scaling.
  - Reallocate the texture if the size changed, as above.

```js
// Uploads the element into the texture. Returns false if the element has no
// paint record yet. In that case, it's uploaded on the next paint event.
function uploadElementWebGL(gl, canvas, texture, element, state) {
  const size = getElementImageSize(canvas, element);
  if (!size) return false;
  const { width, height } = size;

  // Bind the texture, and reallocate it if the size changed (see above).
  allocateElementTexture(gl, texture, state, width, height);
  gl.texElementSubImage2D(gl.TEXTURE_2D, 0, 0, 0, element, { width, height });
  return true;
}

canvas.onpaint = () => {
  try {
    uploadElementWebGL(gl, canvas, texture, uiElement, textureState);
  } catch (err) {
    console.error('texElementSubImage2D copy failed:', err);
  }
};
```

- In WebGPU context, use `drawElementImageToTexture`. Rules:
  - Create the texture with `COPY_DST` and `RENDER_ATTACHMENT` usage, plus `TEXTURE_BINDING` to sample it in shaders. Wrong usage is a WebGPU validation error, not an exception.
  - Pass texture size as `size`. Without it, larger elements clip; with it, the element scales to fill.
  - WebGPU textures can't resize. Recreate on element size change and rebuild referencing bind groups.

```js
// WebGPU textures can't be resized. Create the texture once, and recreate it
// when the element size changes.
function ensureElementTexture(device, state, width, height) {
  if (state.texture?.width === width && state.texture?.height === height) {
    return state.texture;
  }
  state.texture?.destroy();
  state.texture = device.createTexture({
    size: { width, height },
    format: "rgba8unorm",
    usage:
      GPUTextureUsage.TEXTURE_BINDING |
      GPUTextureUsage.COPY_DST |
      GPUTextureUsage.RENDER_ATTACHMENT,
  });
  return state.texture; // Recreate the bind groups that used the previous texture.
}

const textureState = { texture: null };

canvas.onpaint = () => {
  const size = getElementImageSize(canvas, uiElement);
  if (!size) return;
  const previousTexture = textureState.texture;
  const texture = ensureElementTexture(device, textureState, size.width, size.height);
  if (texture !== previousTexture) {
    // New texture: create, or rebuild, the bind groups that reference it.
  }
  try {
    device.queue.drawElementImageToTexture({ source: uiElement }, { texture, size });
  } catch (err) {
    console.error('drawElementImageToTexture copy failed:', err);
  }
};
```

In a `requestAnimationFrame` loop, call `canvas.requestPaint()` so HTML content renders to the canvas. `event.changedElements` lists elements whose rendering changed. Redraw the element, or re-upload its texture, only if descendant HTML changed:

```js
function render() {
  // Request to update the canvas
  canvas.requestPaint();
  requestAnimationFrame(render);
}
requestAnimationFrame(render);

canvas.onpaint = (event) => {
  if (event.changedElements && event.changedElements.length > 0) {
    // Redraw the element, or update its texture, as shown above
  }
  // In WebGL and WebGPU, render the scene, and sync the element geometry as shown in step 6
};
```

6. Sync element geometry.

The browser needs element draw coordinates so DOM position matches pixels for hit testing (e.g. clicks, text selection) and accessibility. Stale geometry leaves a `drawable` element in the accessibility tree without geometry. A canvas hit tests only elements drawn with 2D `drawElementImage()` or registered with `updateElementGeometry()`.

- In 2D, the browser syncs automatically. `drawElementImage()` aligns DOM hit-test bounds and screen reader focus rings with drawn coordinates, so `style.transform` is unnecessary. To manage geometry manually (e.g., drawing an element twice), pass `{ preserveElementGeometry: true }` and apply transforms with `canvas.updateElementGeometry()`.

- In 3D (WebGL or WebGPU), the canvas can't tell where the HTML element is drawn, so you must. Compute a `DOMMatrix` mapping the element border box in CSS pixels to the canvas in CSS pixels; the browser maps 3D space into CSS space with a viewport transform:
  - Normalize the HTML element: HTML sizes in pixels (e.g. 200px wide), while WebGL usually treats objects as "unit squares" (e.g. -0.5 to 0.5). Without normalization, a 200px button looks 200 times larger. This flips the Y-axis: CSS down is positive; WebGL up is positive.
  - Convert the WebGL MVP Matrix to a DOM Matrix.
  - Map to the canvas viewport. This "re-scaling" stretches unit-space math to the CSS pixel size of `<canvas>` and flips the Y-axis back.
  - Calculate the final transform. Multiply in order: Viewport * MVP * Normalization. The combined "map" aligns the HTML element with 3D drawing; the browser performs the perspective divide.

  ```js
  // Maps the element's border box (CSS pixels) to the canvas (CSS pixels), for a
  // quad that spans -0.5 to 0.5 in model space and is drawn with the `mvp` matrix.
  function computeCanvasTransform(canvas, element, mvp) {
    const width = element.offsetWidth;
    const height = element.offsetHeight;

    // 1. Normalize the HTML element (CSS pixels -> WebGL Model Space)
    const toGLModel = new DOMMatrix()
      // Scale pixels to 1 unit, flip Y (as in CSS it points down, and in WebGL it points up)
      .scale(1 / width, -1 / height, 1 / height)
      // Center the origin: (0,0) becomes (-width/2, -height/2) before scaling
      .translate(-width / 2, -height / 2);

    // 2. Convert WebGL MVP Matrix to DOM Matrix
    const mvpDOM = new DOMMatrix(Array.from(mvp));

    // 3. Map to the canvas viewport, in CSS pixels
    const clipToCanvasViewport = new DOMMatrix()
      // Move center (0,0) to center of canvas
      .translate(canvas.clientWidth / 2, canvas.clientHeight / 2)
      // Scale normalized clip (-1..1) to viewport size, and flip Y back
      .scale(canvas.clientWidth / 2, -canvas.clientHeight / 2, canvas.clientHeight / 2);

    // 4. Multiply: (Clip -> Pixels) * (MVP) * (pixels -> unit square)
    return clipToCanvasViewport.multiply(mvpDOM).multiply(toGLModel);
  }
  ```

Pass the transform to `canvas.updateElementGeometry()` as `canvasTransform`. This moves the HTML element over its rendered pixels, so clicks and text selection hit the real element. The browser also uses it for accessibility bounds, like screen reader focus rings:

  ```js
  canvas.updateElementGeometry(targetHTMLElement, {
    canvasTransform: computeCanvasTransform(canvas, targetHTMLElement, htmlElementMVP),
  });
  ```

Hit-testing options:
  - Each `updateElementGeometry()` call moves the element to the top of hit-test order. Pass `{ preserveHitTestOrder: true }` to keep its position.
  - Call `canvas.clearElementGeometry(element)` to remove an element from hit testing, e.g. when hidden.

## Example code

### 2D Canvas

```html
<canvas id="canvas" content="drawable" style="width: 400px; height: 200px;">
  <div id="ui-element" drawable>
    <p>
      This text is rendered inside the canvas but is present in the DOM tree.
    </p>
    <input type="email" name="email" placeholder="enter your email" />
    <button type="button">Submit</button>
  </div>
</canvas>

<script>
  const canvas = document.getElementById("canvas");
  const ctx = canvas.getContext("2d");
  const uiElement = document.getElementById("ui-element");

  canvas.onpaint = () => {
    ctx.reset();
    // Draw the HTML element at x:0, y:0. The browser syncs the DOM location
    // with the drawn location.
    ctx.drawElementImage(uiElement, 0, 0);
  };

  // Handle resizing to match device pixels
  const observer = new ResizeObserver(([entry]) => {
    const dpc = entry.devicePixelContentBoxSize;
    canvas.width = dpc
      ? dpc[0].inlineSize
      : Math.round(entry.contentRect.width * window.devicePixelRatio);
    canvas.height = dpc
      ? dpc[0].blockSize
      : Math.round(entry.contentRect.height * window.devicePixelRatio);
    canvas.requestPaint();
  });

  const supportsDevicePixelContentBox =
    typeof ResizeObserverEntry !== "undefined" &&
    "devicePixelContentBoxSize" in ResizeObserverEntry.prototype;
  const options = supportsDevicePixelContentBox
    ? { box: "device-pixel-content-box" }
    : {};
  observer.observe(canvas, options);
</script>
```

### WebGL Canvas

```html
<canvas id="canvas" content="drawable" style="width: 400px; height: 400px;">
  <div id="ui-element" drawable>
    <p>WebGL UI Element</p>
    <button>Action</button>
  </div>
</canvas>

<script>
  const canvas = document.getElementById("canvas");
  const gl = canvas.getContext("webgl2");
  const uiElement = document.getElementById("ui-element");

  // getElementImageSize(), allocateElementTexture(), and uploadElementWebGL()
  // are defined in step 5.
  // computeCanvasTransform() is defined in step 6.

  // Setup WebGL texture...
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  const textureState = { width: 0, height: 0 };

  canvas.onpaint = () => {
    // 1. Update texture with HTML content
    try {
      uploadElementWebGL(gl, canvas, texture, uiElement, textureState);
    } catch (err) {
      console.error('texElementSubImage2D copy failed:', err);
    }

    // ... Render your 3D scene here, calculating htmlElementMVP matrix ...

    // 2. Sync DOM position, hit testing, and accessibility bounds with 3D scene
    canvas.updateElementGeometry(uiElement, {
      canvasTransform: computeCanvasTransform(canvas, uiElement, htmlElementMVP),
    });
  };
</script>
```

### WebGPU Canvas

```html
<canvas id="canvas" content="drawable" style="width: 400px; height: 400px;">
  <div id="ui-element" drawable>
    <p>WebGPU UI Element</p>
  </div>
</canvas>

<script>
  const canvas = document.getElementById("canvas");
  const context = canvas.getContext("webgpu");
  const uiElement = document.getElementById("ui-element");

  // getElementImageSize() and ensureElementTexture() are defined in step 5.
  // computeCanvasTransform() is defined in step 6.

  // Setup WebGPU...
  // const device = ...
  const textureState = { texture: null };

  canvas.onpaint = () => {
    // 1. Copy HTML content to a texture that matches the element size
    const size = getElementImageSize(canvas, uiElement);
    if (size) {
      const previousTexture = textureState.texture;
      const texture = ensureElementTexture(device, textureState, size.width, size.height);
      if (texture !== previousTexture) {
        // New texture: create, or rebuild, the bind groups that reference it.
      }
      try {
        device.queue.drawElementImageToTexture({ source: uiElement }, { texture, size });
      } catch (err) {
        console.error('drawElementImageToTexture copy failed:', err);
      }
    }

    // ... Render your 3D scene here, calculating htmlElementMVP matrix ...

    // 2. Sync DOM position, hit testing, and accessibility bounds (same matrix math as WebGL)
    canvas.updateElementGeometry(uiElement, {
      canvasTransform: computeCanvasTransform(canvas, uiElement, htmlElementMVP),
    });
  };
</script>
```

## Best Practices

- MANDATORY: Check HTML-in-Canvas support before use.
- MANDATORY: Always add the `content="drawable"` attribute to the `<canvas>` element.
- MANDATORY: Add `drawable` to every drawn element, including direct canvas children.
- MANDATORY: Use an `onpaint` handler to render HTML content.
- MANDATORY: Use `drawElementImage` in 2D or `drawElementImageToTexture` in WebGPU for rendering.
- MANDATORY: In WebGL, pre-allocate the texture with `texImage2D()` once (at init or size change), reallocate only on size change, and set `TEXTURE_MIN_FILTER` to `LINEAR`.
- MANDATORY: In WebGL, render to a `texImage2D()` texture sized from `captureElementImage()` with `texElementSubImage2D`.
- MANDATORY: In WebGPU, size the texture from `captureElementImage()`, recreate only on size change, create with `COPY_DST` and `RENDER_ATTACHMENT` usage, and pass texture size as `size`.
- MANDATORY: Sync element geometry with rendered content. 2D `drawElementImage` does this automatically; in WebGL and WebGPU call `canvas.updateElementGeometry(element, { canvasTransform })`.
- MANDATORY: Use `ResizeObserver` to observe screen size and update canvas size to match device pixels.
- DO NOT embed cross-origin content in a canvas; it isn't supported.
- DO NOT initialize `ResizeObserver` in `onpaint`; it may leak memory.

## Fallback strategies

HTML-in-canvas: Limited availability.
Supported by: Chrome 157 (Nov 2026) and Edge 157 (Nov 2026).
Unsupported in: Firefox and Safari.

HTML-in-Canvas lacks full browser support, so a fallback is typically required.

Use HTML-in-Canvas when supported for its performance benefits.

The fallback depends on use case: without HTML-in-Canvas support, place interactive HTML content over the canvas with CSS.

### HTML-in-Canvas polyfills

Use this polyfill to mimic HTML-in-Canvas where unsupported.

1. Install or embed the library:

```
# Install
npm install three-html-render
```

```
# Embed
<script src="https://cdn.jsdelivr.net/npm/three-html-render/dist/polyfill.js"></script>
```

2. Run `installHtmlInCanvasPolyfill()` to translate HTML-in-Canvas.
