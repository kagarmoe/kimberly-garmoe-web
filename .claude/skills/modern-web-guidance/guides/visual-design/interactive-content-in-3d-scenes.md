# Enable interactive HTML content in 3D scenes
HTML-in-Canvas API renders real DOM directly inside canvas element. In 3D contexts like WebGL, WebGPU, Three.js, add `content="drawable"` to canvas and `drawable` to descendant HTML elements to project them into 3D scene. Because HTML elements stay in active DOM layout tree, they keep full interactivity: Users click buttons, select text, and trigger focus states natively without complex raycasting/custom event handling.
## How to implement
### WebGL and WebGPU
For WebGL/WebGPU, follow these steps:
1. Check browser support for HTML-in-Canvas:
```
if ('content' in HTMLCanvasElement.prototype) {
  // Use HTML in Canvas API
} else {
  // Use fallback strategy
}
```
2. Initialize `<canvas>` for descendant HTML elements: Add `content="drawable"` to `<canvas>`, place HTML content inside `<canvas>`, and add `drawable` to every element draw. A `drawable` element captures its subtree, except nested descendants are `drawable`:
```html
<canvas id="canvas" content="drawable">
  <div id="html-content" drawable></div>
</canvas>
```
3. Scale canvas grid to device scale factor to prevent blurriness:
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
4. Render HTML content to texture in `canvas.onpaint` handler. Upload element only after canvas paints it: Call `canvas.requestPaint()` to request `paint` event. Size texture from `canvas.captureElementImage(element)`. Its `width` and `height` are canvas grid (backing store) pixels; round up with `Math.ceil()`. `captureElementImage()` throws if element has no paint record: Call `requestPaint()` and retry on next `paint` event.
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
- In WebGL context, pre-allocate texture backing with `texImage2D`. Snippets use WebGL 2 context (`canvas.getContext("webgl2")`). Allocate texture storage by calling `texImage2D()` with `null` not pixel data; this reserves GPU memory of given size and format without uploading pixels. Rules:
- Size texture from `captureElementImage()`, as shown above.
- Allocate level 0 only on first upload/size change; reallocation clears texture. Use mutable storage: Immutable `texStorage2D()` storage cannot resize when element changes size.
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
- Then render HTML content to texture in WebGL with `texElementSubImage2D`. Rules:
- Pass `{ width, height }` in config. Copy fills allocated texture regardless of canvas scaling.
- Reallocate texture if size changed, as shown above.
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
- Create texture with `COPY_DST` and `RENDER_ATTACHMENT` usage; add `TEXTURE_BINDING` to sample in shaders. Wrong usage reports WebGPU validation error, not exception.
- Pass texture size as `size`. Without `size`, larger element clips to texture; with `size`, element scales to fill it.
- WebGPU textures cannot resize. Recreate texture when element size changes and rebuild bind groups reference it.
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
With `requestAnimationFrame` render loop, call `canvas.requestPaint()` in loop to ensure HTML content renders to canvas. `event.changedElements` lists elements whose rendering changed. Re-upload texture only when descendant HTML elements update:
```js
function render() {
  // Request to update the canvas
  canvas.requestPaint();
  requestAnimationFrame(render);
}
requestAnimationFrame(render);

canvas.onpaint = (event) => {
  if (event.changedElements && event.changedElements.length > 0) {
    // Update the texture as shown above
  }
  // Render the scene, and sync the element geometry as shown in step 5
};
```
5. Sync element geometry. Compute `DOMMatrix` mapping element border box in CSS pixels to canvas in CSS pixels. Browser maps 3D coordinate space to CSS coordinate space with viewport transform. To do this:
- Normalize HTML element. HTML elements use pixels (e.g., 200px wide); WebGL usually treats objects as "unit squares", e.g. -0.5 to 0.5. Without normalization, 200px button looks 200 times larger. This flips Y-axis: In CSS down is positive; in WebGL up is positive.
- Convert WebGL MVP Matrix to DOM Matrix.
- Map to canvas viewport. This "re-scaling" phase stretches unit-space math to match CSS pixel dimensions of `<canvas>` on screen, and flips Y-axis back.
- Calculate final transform: Multiply matrices in order Viewport
* MVP
* Normalization. One combined transform maps where HTML element must sit to align with 3D drawing. Browser performs perspective divide.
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
Pass transform to `canvas.updateElementGeometry()` as `canvasTransform`. This moves HTML element directly over its rendered pixels, so clicks/text selection hit real HTML element. Browser uses transform for accessibility bounds, e.g. Screen reader focus rings:
  ```js
  canvas.updateElementGeometry(targetHTMLElement, {
    canvasTransform: computeCanvasTransform(canvas, targetHTMLElement, htmlElementMVP),
  });
  ```
Use these options to control hit testing:
- Each `updateElementGeometry()` call moves element to top of hit-testing order. Pass `{ preserveHitTestOrder: true }` to keep its position.
- Call `canvas.clearElementGeometry(element)` to remove element from hit testing, e.g. When hidden.
### Three.js
1. Check if HTML-in-Canvas is supported in browser:
```js
if ('content' in HTMLCanvasElement.prototype) {
  // Use HTML in Canvas API
} else {
  // Use fallback strategy
}
```
2. Create custom geometry and material for HTML content.
3. Pass DOM element to THREE.HTMLTexture. Renderer adds element to its canvas and sets required attributes:
```js
  material.map = new THREE.HTMLTexture(element);
  mesh = new THREE.Mesh( geometry, material );
  scene.add( mesh );
```
4. Register mesh with `InteractionManager` to make HTML element interactive. It keeps element aligned with mesh and syncs element geometry with canvas, so clicks and text selection hit real HTML element. Call `interactions.update()` in animation loop before rendering:
```js
  import { InteractionManager } from 'three/addons/interaction/InteractionManager.js';

  const interactions = new InteractionManager();
  interactions.connect( renderer, camera );
  interactions.add( mesh );

  // In the animation loop
  interactions.update();
  renderer.render( scene, camera );
```
## Example code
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
  // are defined in step 4.
  // computeCanvasTransform() is defined in step 5.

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

  // getElementImageSize() and ensureElementTexture() are defined in step 4.
  // computeCanvasTransform() is defined in step 5.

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
### Three.js

```js
// 1. Initialize Three.js camera, scene, renderer, mesh, interactions;

// 2. Ensure HTML-in-Canvas feature support
if (!('content' in HTMLCanvasElement.prototype)) {
  // Use a fallback strategy
}

// 3. Initialize the source HTML DOM element
const element = document.createElement('div');
element.innerHTML = '<h1>Hello World</h1>';

// 4. Create geometry and material
const geometry = new RoundedBoxGeometry( 100, 100, 100, 10, 10 );
const material = new THREE.MeshStandardMaterial( { roughness: 0, metalness: 0.5 } );

// 5. Pass the DOM element into THREE.HTMLTexture
material.map = new THREE.HTMLTexture(element);

mesh = new THREE.Mesh( geometry, material );
scene.add( mesh );

// 6. Make the HTML element interactive
interactions = new InteractionManager();
interactions.connect( renderer, camera );
interactions.add( mesh );

// 7. Render Loop
function animate() {
  // Keep the HTML element aligned with the mesh, so it receives input
  interactions.update();
  renderer.render(scene, camera);
}
```
## Best Practices
- MANDATORY: Check browser support for HTML-in-Canvas API before use.
- MANDATORY: For WebGL/WebGPU, always add `content="drawable"` to `<canvas>`.
- MANDATORY: For WebGL/WebGPU, add `drawable` to every drawn element, including direct canvas children.
- MANDATORY: For WebGL/WebGPU, use `onpaint` handler to render HTML content to canvas.
- MANDATORY: For WebGL, pre-allocate texture buffer once with `texImage2D()` (at initialization/element size change). Reallocate only on size change; set `TEXTURE_MIN_FILTER` to `LINEAR`.
- MANDATORY: For WebGL, use `texElementSubImage2D` to render HTML content to texture pre-allocated with `texImage2D()`, sized from `captureElementImage()`.
- MANDATORY: For WebGPU, use `drawElementImageToTexture` to render HTML content to canvas. Size texture from `captureElementImage()`; recreate only on size change. Create texture with `COPY_DST` and `RENDER_ATTACHMENT` usage, and pass texture size as `size`.
- MANDATORY: For WebGL/WebGPU, sync HTML element geometry with rendered content via `canvas.updateElementGeometry(element, { canvasTransform })`.
- MANDATORY: For Three.js, register mesh with `InteractionManager` and call `interactions.update()` in animation loop so HTML element receives input.
- MANDATORY: Observe screen size and update canvas size to device pixels, e.g. With `ResizeObserver`.
- DO NOT embed cross-origin content in canvas; it's unsupported.
- DO NOT initialize `ResizeObserver` in `onpaint` handler; it may leak memory.
### Fallback strategies
HTML-in-canvas: Limited availability. Support: Chrome 157 (Nov 2026) and Edge 157 (Nov 2026). No support: Firefox and Safari. API isn't supported in all modern browsers, so fallback is usually required. Given its improved performance benefits, use HTML-in-Canvas when supported. Fallback strategy depends on use case. E.g., for interactive HTML content in canvas without HTML-in-Canvas support, place HTML content over canvas with CSS.
### HTML-in-Canvas polyfill
Use this polyfill script to mimic HTML-in-Canvas API in unsupported browsers.
1. Install/embed library:
```
# Install
npm install three-html-render
```

```
# Embed
<script src="https://cdn.jsdelivr.net/npm/three-html-render/dist/polyfill.js"></script>
```
2. Run `installHtmlInCanvasPolyfill()` to translate HTML-in-Canvas.