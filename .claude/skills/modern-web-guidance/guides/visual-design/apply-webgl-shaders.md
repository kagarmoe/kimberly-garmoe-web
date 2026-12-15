# Apply WebGL shaders to HTML content

WebGL shaders provide GPU-accelerated visual effects, including dynamic ripple distortions, lighting models, color grading, and custom vertex transformations. HTML-in-Canvas API applies WebGL textures to HTML content. This lets you apply fragment and vertex shaders natively to interactive UI components, e.g. buttons, input fields, and rich text, while keeping native accessibility, text selection, and DOM event handling.

## How to implement

1. Check if browser supports HTML-in-Canvas:

```js
if ('content' in HTMLCanvasElement.prototype) {
  // Use HTML in Canvas API
} else {
  // Use fallback strategy
}
```

2. Add `content="drawable"` to `<canvas>` element.
3. Place HTML content inside `<canvas>`, and add `drawable` to every element you draw. Element with `drawable` captures its subtree, except nested descendants are `drawable`.

```html
<canvas id="canvas" content="drawable">
  <div id="html-content" drawable></div>
</canvas>
```

4. Scale canvas grid to device scale factor to prevent blurriness:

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

5. Pre-allocate texture backing with `texImage2D`. Snippets in this guide use WebGL 2 context (`canvas.getContext("webgl2")`).

Allocate texture storage first by calling `texImage2D()` with `null` instead of pixel data. This reserves GPU memory of given size and format without uploading pixels. Rules:
  - Size texture from `canvas.captureElementImage(element)`. Its `width` and `height` are in canvas grid (backing store) pixels; round them up with `Math.ceil()`. `captureElementImage()` throws if element has no paint record yet: call `requestPaint()`, and retry on next `paint` event.
  - Allocate level 0 only on first upload or when size changes, because reallocating clears texture. Use mutable storage: immutable `texStorage2D()` storage can't resize when element changes size.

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

6. Render HTML content to texture in `canvas.onpaint` event handler using `texElementSubImage2D`. Rules:
  - Upload element only after canvas has painted it. Upload from `paint`, and call `canvas.requestPaint()` to request one.
  - Pass `{ width, height }` in config. Copy then fills allocated texture regardless of canvas scaling.
  - Reallocate texture if size changed, as in step 5.

```js
// Uploads the element into the texture. Returns false if the element has no
// paint record yet. In that case, it's uploaded on the next paint event.
function uploadElementWebGL(gl, canvas, texture, element, state) {
  const size = getElementImageSize(canvas, element);
  if (!size) return false;
  const { width, height } = size;

  // Bind the texture, and reallocate it if the size changed (step 5).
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

  In `requestAnimationFrame` render loop, call `canvas.requestPaint()` inside loop so HTML content renders to canvas. `event.changedElements` lists elements whose rendering changed. Re-upload texture only when descendant HTML elements update:

  ```js
  function render() {
    // Request to update the canvas
    canvas.requestPaint();
    requestAnimationFrame(render);
  }
  requestAnimationFrame(render);

  canvas.onpaint = (event) => {
    if (event.changedElements && event.changedElements.length > 0) {
      // Update the texture with uploadElementWebGL()
    }
    // Render the scene, and sync the element geometry as shown in step 7
  };
  ```

7. Sync element geometry.

Compute `DOMMatrix` mapping element's border box in CSS pixels to canvas in CSS pixels. Browser must map from 3D coordinate space into CSS coordinate space with viewport transform. To do this:
  - Normalize HTML element. HTML elements are sized in pixels (e.g. 200px wide). WebGL usually treats objects as "unit squares", e.g. -0.5 to 0.5. Without normalization, 200px button looks 200 times larger. This flips Y-axis: CSS down is positive; WebGL up is positive.
  - Convert WebGL MVP matrix to DOM matrix.
  - Map to canvas viewport. This "re-scaling" stretches unit-space math back to CSS pixel dimensions of your `<canvas>` element on screen, and flips Y-axis back.
  - Calculate final transform. Multiply matrices in order: Viewport * MVP * Normalization. Combined transform is "map" telling browser where HTML element must sit to align with 3D drawing. Browser performs perspective divide.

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

Pass transform to `canvas.updateElementGeometry()` as `canvasTransform`. This moves HTML element on top of its rendered pixels. Clicking button or selecting text then hits real HTML element. Browser uses transform for accessibility bounds, e.g. screen reader focus rings:

  ```js
  canvas.updateElementGeometry(targetHTMLElement, {
    canvasTransform: computeCanvasTransform(canvas, targetHTMLElement, htmlElementMVP),
  });
  ```

Options to control hit testing:
  - Each `updateElementGeometry()` call moves element to top of hit-testing order. Pass `{ preserveHitTestOrder: true }` to keep its position.
  - Call `canvas.clearElementGeometry(element)` to remove element from hit testing, e.g. when hidden.
  - Pass `{ canvasClip }`, `DOMRectInit` in `canvasTransform` coordinate space, to limit hit-testable area, e.g. when only part of element is drawn.

## Example code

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

  // getElementImageSize() and allocateElementTexture() are defined in step 5.
  // uploadElementWebGL() is defined in step 6.
  // computeCanvasTransform() is defined in step 7.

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

## Best Practices

- **MANDATORY**: Check browser support for HTML-in-Canvas before use.
- **MANDATORY**: Always add `content="drawable"` to `<canvas>` element.
- **MANDATORY**: ALWAYS add `drawable` to canvas direct children.
- **MANDATORY**: Add `drawable` to every element you want to draw independently from its parents.
- **MANDATORY**: Use `onpaint` event handler to render HTML content to canvas.
- **MANDATORY**: Pre-allocate texture buffer once with `texImage2D()` (at initialization or on element size change). Reallocate only when size changes, and set `TEXTURE_MIN_FILTER` to `LINEAR`.
- **MANDATORY**: Use `texElementSubImage2D` to render HTML content to texture pre-allocated with `texImage2D()`, sized from `captureElementImage()`.
- **MANDATORY**: Sync HTML element geometry with rendered content by calling `canvas.updateElementGeometry(element, { canvasTransform })`.
- **MANDATORY**: Use `ResizeObserver` to observe screen size and update canvas size to device pixels.
- **DO NOT** embed cross-origin content in canvas; it is unsupported.
- **DO NOT** initialize `ResizeObserver` inside `onpaint` handler; it may leak memory.

### Fallback strategies

Support for HTML-in-canvas: Limited availability.
Supported by: Chrome 157 (Nov 2026) and Edge 157 (Nov 2026).
Unsupported in: Firefox and Safari.

HTML-in-Canvas is not supported in all modern browsers, so fallback strategy is typically required.

However, HTML-in-Canvas has performance benefits, so use it when browser supports it.

Fallback depends on use case. E.g., for interactive HTML content in canvas, if HTML-in-Canvas is unsupported, place HTML content over canvas with CSS.

### HTML-in-Canvas polyfill

Use this polyfill script to mimic HTML-in-Canvas API in browsers without support.

1. Install or embed library:

```
# Install
npm install three-html-render
```

```
# Embed
<script src="https://cdn.jsdelivr.net/npm/three-html-render/dist/polyfill.js"></script>
```

2. Run `installHtmlInCanvasPolyfill()` to translate HTML-in-Canvas.
