# Export HTML content from canvas

Web apps often export rich HTML as images or video: dashboards, styled documents, charts. Historically this needed bulky libraries parsing DOM and CSS to rebuild a visual copy on canvas: expensive, error-prone, often lacking modern CSS layout support. HTML-in-Canvas renders real DOM elements directly in the canvas context. The native browser renderer paints the HTML subtree pixel-perfectly; export it with built-in canvas methods such as `toDataURL()`, `toBlob()`, or `captureStream()`.

## How to implement

1. Check if HTML-in-Canvas is supported in the browser:

```js
if ('content' in HTMLCanvasElement.prototype) {
  // Use HTML in Canvas API
} else {
  // Use fallback strategy
}
```

2. Initialize the canvas for descendant HTML. Add `content="drawable"` to `<canvas>` and put HTML inside it. Add `drawable` to every drawn element. A `drawable` element captures its subtree, except nested `drawable` descendants:

```html
<canvas id="canvas" content="drawable">
  <div id="html-content" drawable></div>
</canvas>
```

3. Scale the canvas grid to the device scale factor to prevent blurriness:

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

4. Render HTML content to the canvas in a `canvas.onpaint` event handler.
- In 2D, `drawElementImage` draws the last snapshot of a `drawable` element and its drawable subtree (excluding other drawable children), from the border box before CSS transforms:

```js
canvas.onpaint = () => {
  ctx.reset();
  // Draw the form element at x:0, y:0
  ctx.drawElementImage(form_element, 0, 0);
};
```

- In WebGL and WebGPU, copy the element into a texture. Size the texture from `canvas.captureElementImage(element)`. Its `width` and `height` are canvas grid (backing store) pixels; round up with `Math.ceil()`. `captureElementImage()` throws if no paint record exists yet. Call `requestPaint()` and retry on the next `paint` event.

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

- In WebGL, pre-allocate texture backing with `texImage2D`. Snippets use WebGL 2 (`canvas.getContext("webgl2")`). Call `texImage2D()` with `null` instead of pixels to reserve GPU memory of the given size/format without upload. Rules:
  - Size the texture from `captureElementImage()`, as above.
  - Allocate level 0 only on first upload or size change (reallocation clears the texture). Use mutable storage: immutable `texStorage2D()` cannot resize with the element.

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

- Then, in WebGL, render HTML content to the texture with `texElementSubImage2D`. Follow these rules:
  - Pass `{ width, height }` in config; the copy fills the allocated texture regardless of canvas scale.
  - Reallocate the texture on size change, as above.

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

- In WebGPU, use `drawElementImageToTexture`. Follow these rules:
  - Create the texture with `COPY_DST` and `RENDER_ATTACHMENT` usage; add `TEXTURE_BINDING` to sample in shaders. Wrong usage causes a WebGPU validation error, not an exception.
  - Pass texture size as `size`. Without `size`, a larger element clips to the texture; with `size`, it scales to fill.
  - Recreate the texture on element size change. Rebuild bind groups referencing it.

```js
// Create the texture once, and recreate it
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

In a `requestAnimationFrame` render loop, call `canvas.requestPaint()` so HTML content renders to the canvas. `event.changedElements` lists rendered elements that changed. Redraw the element or re-upload its texture only if descendant HTML elements changed:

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
    // In WebGL and WebGPU, render the scene, and sync the element geometry as shown in step 5
  };
  ```

5. Sync element geometry.

The browser must know where the HTML element is drawn so DOM position matches pixels (e.g. for clicks and typing). A canvas hit-tests only elements drawn with 2D `drawElementImage()` or registered with `updateElementGeometry()`.

- 2D syncs automatically. `drawElementImage()` aligns DOM hit-test bounds and screen reader focus rings with drawn coordinates; do not set `style.transform`. For manual geometry (e.g. drawing the same element more than once), pass `{ preserveElementGeometry: true }` to `drawElementImage()` and apply transforms with `canvas.updateElementGeometry()`.

- In 3D (WebGL or WebGPU), the canvas cannot locate the HTML element, so you must. Compute a `DOMMatrix` mapping the element border box (CSS pixels) to canvas pixels. The browser maps 3D coordinate space to CSS space via a viewport transform. Do this:
  - Normalize the HTML element. HTML sizes are in pixels (e.g. 200px wide); WebGL treats objects as "unit squares", e.g. -0.5 to 0.5. Without normalization, a 200px button looks 200 times larger. This flips Y (CSS down positive; WebGL up positive).
  - Convert the WebGL MVP matrix to a DOM matrix.
  - Map to canvas viewport. This "re-scaling" stretches unit-space math to the on-screen CSS pixel size of `<canvas>` and flips Y back.
  - Calculate the final transform: multiply matrices in order Viewport * MVP * Normalization. The browser does the perspective divide, so one transform "maps" exactly where the HTML element sits to align with 3D drawing.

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

Pass the transform to `canvas.updateElementGeometry()` as `canvasTransform`. This moves the HTML element over its pixels so clicks/text selection hit the real element. The browser also uses it for accessibility bounds, e.g. screen reader focus rings:

  ```js
  canvas.updateElementGeometry(targetHTMLElement, {
    canvasTransform: computeCanvasTransform(canvas, targetHTMLElement, htmlElementMVP),
  });
  ```

Use these options to control hit testing:
  - Each `updateElementGeometry()` call moves the element to the top of hit-test order. Pass `{ preserveHitTestOrder: true }` to keep its position.
  - Call `canvas.clearElementGeometry(element)` to remove it from hit testing, e.g. when hidden.

6. Use regular canvas export methods such as `toDataURL()`, `toBlob()`, or `captureStream()`. Exported data includes rendered HTML.

## Example code

```html
<body>
    <canvas id="canvas" style="width: 400px; height: 200px;" content="drawable">
        <input id="element" drawable>
    </canvas>
    
    <button id="download">Download Image</button>

    <script>
        const canvas = document.getElementById('canvas');
        const ctx = canvas.getContext('2d');
        const element = document.getElementById('element');
        const download = document.getElementById('download');

        canvas.onpaint = (event) => {
            ctx.reset();
            // Draw the element into the canvas. The browser synchronizes its
            // DOM position for hit testing (typing).
            ctx.drawElementImage(element, 10, 10);
        };

        download.onclick = () => {
            // Export the canvas content as an image
            const dataURL = canvas.toDataURL('image/png');
            const link = document.createElement('a');
            link.download = 'exported-canvas.png';
            link.href = dataURL;
            link.click();
        };

        // Re-initialize canvas size on screen resize
        const observer = new ResizeObserver(([entry]) => {
            const dpc = entry.devicePixelContentBoxSize;
            canvas.width = dpc ? dpc[0].inlineSize : Math.round(entry.contentRect.width * window.devicePixelRatio);
            canvas.height = dpc ? dpc[0].blockSize : Math.round(entry.contentRect.height * window.devicePixelRatio);
            canvas.requestPaint();
        });
        const supportsDevicePixelContentBox = 
            typeof ResizeObserverEntry !== 'undefined' && 
            'devicePixelContentBoxSize' in ResizeObserverEntry.prototype;
        const options = supportsDevicePixelContentBox ? { box: 'device-pixel-content-box' } : {};
        observer.observe(canvas, options);
    </script>
</body>
```

## Best Practices

- **MANDATORY**: Check HTML-in-Canvas API support before use.
- **MANDATORY**: Always add `content="drawable"` to `<canvas>`.
- **MANDATORY**: Add `drawable` to every drawn element, including direct canvas children.
- **MANDATORY**: Render HTML content to the canvas in an `onpaint` event handler.
- **MANDATORY**: Render HTML content with `drawElementImage` in 2D or `drawElementImageToTexture` in WebGPU.
- **MANDATORY**: In WebGL, pre-allocate the texture buffer once with `texImage2D()` (at init or element size change). Reallocate only on size change; set `TEXTURE_MIN_FILTER` to `LINEAR`.
- **MANDATORY**: In WebGL, render HTML content to a texture pre-allocated with `texImage2D()` (sized from `captureElementImage()`) using `texElementSubImage2D`.
- **MANDATORY**: In WebGPU, size the texture from `captureElementImage()`; recreate only on size change. Create it with `COPY_DST` and `RENDER_ATTACHMENT` usage, and pass texture size as `size`.
- **MANDATORY**: Sync HTML element geometry with rendered content. 2D `drawElementImage` does it automatically. In WebGL and WebGPU, call `canvas.updateElementGeometry(element, { canvasTransform })`.
- **MANDATORY**: Use `ResizeObserver` to observe screen size and update canvas size to device pixels.
- **DO NOT** embed cross-origin content in a canvas; unsupported.
- **DO NOT** initialize `ResizeObserver` in the `onpaint` handler; it can leak memory.

## Fallback strategies

Support for HTML-in-canvas: Limited availability.
Supported: Chrome 157 (Nov 2026), Edge 157 (Nov 2026).
Unsupported: Firefox, Safari.

HTML-in-Canvas lacks full modern browser support, so a fallback is typically needed. For its performance benefits, use it where supported.

To export HTML content from canvas, use libraries such as `html2canvas`, `dom-to-image`, or `snapdom`.

To capture HTML interactions frame by frame, e.g. for streaming, capture DOM mutations with libraries such as `rrweb`.

Alternatively, warn that HTML media export is unsupported because the browser lacks HTML-in-Canvas.
