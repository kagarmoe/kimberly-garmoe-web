# Rendering scenes with thousands of different objects

CAD viewers, design tools, and map renderers draw thousands of differently meshed, materialed, or styled objects. Large 3D worlds (cities, terrain) decide each frame which objects the camera sees. Thousands of `setPipeline()`, `setBindGroup()`, `setVertexBuffer()`, and `draw()` calls each `requestAnimationFrame` saturate the main thread, even when the GPU draws easily.

WebGPU cuts this work in two ways WebGL 2 lacks:

- **Render bundles** (`GPURenderBundle`, recorded with `GPURenderBundleEncoder`) record and validate draw commands once. Each frame, `renderPass.executeBundles([bundle])` replays them in one call. Per-frame JavaScript, browser-to-GPU communication, and validation costs stop growing with draw call count.
- **Compute shaders and indirect draws** let the GPU choose objects and counts, with no JavaScript loop each frame.

The GPU still executes every draw, and the browser translates each into native commands. Measure frame times before and after; savings vary.

> [!NOTE]
> For non-drawing calculations, see `data-parallel-computation` (via `npx -y modern-web-guidance@latest retrieve "data-parallel-computation"`).

## Choose when WebGPU is faster

WebGPU can beat WebGL 2 for scenes needing features it lacks. Measure realistic scenes to confirm:

- **Objects stable between frames** (WebGPU render bundles): CAD assemblies, layered design tools, maps with styled tiles. WebGL 2 issues and validates each object every frame; a bundle records and validates once, then replays in one call per frame. Transforms, colors, and camera data can still change.
- **Per-frame visibility across many objects** (WebGPU compute shaders and indirect draws, see "Cull objects on the GPU"): moving-camera cities, terrain, or point clouds. A compute shader tests objects on the GPU and writes the visible count to a buffer; `drawIndexedIndirect()` reads it without a JS loop. Indirect draws can use a bundle; WebGL 2 lacks both, so the CPU decides.
- **Per-frame GPU instance updates** (WebGPU compute shaders): particle simulations or animated crowds. A compute shader updates instance data in a storage buffer; the instanced draw reads it directly. WebGL 2 needs transform feedback, texture copies, or JavaScript uploads.

For **many copies of one mesh, static or JavaScript-updated** (map markers, grid tiles), WebGPU is not faster: instancing is one call in both APIs with the same GPU work. In WebGPU, draw identical meshes with one `draw(vertexCount, instanceCount)` call reading per-instance data via `@builtin(instance_index)`, recorded in the bundle.

Draw calls that change each frame (e.g. a selection highlight) can be regular calls in the same render pass as a bundle.

## Create the GPU device

Request a new adapter per device, even after device loss; one adapter creates one device.

- `requestAdapter()` resolves to `null` when no suitable GPU exists. `requestDevice()` can reject on unsupported features or limits. Treat both as "use the fallback".
- Request only features and limits your app uses. A device enforces its creation limits, so validation errors match on every device regardless of development machine. Higher limits can cost performance.
- Request `shader-f16` only when the app uses `f16` and the adapter supports it; otherwise `requestDevice()` rejects.
- Default `maxStorageBufferBindingSize` (128 MiB) and `maxBufferSize` (256 MiB) suffice for most apps. Request larger limits only when needed, within adapter support.

```js
const LARGE_BUFFER_BYTES = 1024 * 1024 * 1024; // 1 GiB: set this to the largest buffer your app creates

// Returns null when the GPU path isn't available; use the fallback then.
async function createGpuDevice({ f16 = false, largeBuffers = false } = {}) {
  if (!('gpu' in navigator)) return null;
  try {
    const adapter = await navigator.gpu.requestAdapter(); // New adapter per device
    if (!adapter) return null;
    // Only request what's needed. The device enforces exactly the features and limits it
    // was created with, so exceeding a default limit fails on every device, not only on
    // users' devices with lower limits than the development machine.
    const supportsF16 = f16 && adapter.features.has('shader-f16');
    const requiredLimits = {};
    if (largeBuffers) {
      requiredLimits.maxBufferSize = Math.min(LARGE_BUFFER_BYTES, adapter.limits.maxBufferSize);
      requiredLimits.maxStorageBufferBindingSize =
        Math.min(LARGE_BUFFER_BYTES, adapter.limits.maxStorageBufferBindingSize);
    }
    const device = await adapter.requestDevice({
      requiredFeatures: supportsF16 ? ['shader-f16'] : [],
      requiredLimits,
    });
    return { device, supportsF16 };
  } catch {
    return null;
  }
}
```

For more resources, such as maximum-size datasets, request adapter maximums. Check `device.limits` before allocating; maximums differ per device:

```js
const device = await adapter.requestDevice({
  requiredLimits: {
    maxBufferSize: adapter.limits.maxBufferSize,
    maxStorageBufferBindingSize: adapter.limits.maxStorageBufferBindingSize,
  },
});
```

Default limits suffice here; this guide avoids `f16`. Request neither:

```js
const gpu = await createGpuDevice({ f16: false, largeBuffers: false });
if (!gpu) return useFallbackRenderer();
const { device } = gpu;
const presentationFormat = navigator.gpu.getPreferredCanvasFormat();
```

Create pipelines, buffers, and bind groups first. Get the WebGPU context only after they succeed: a canvas with a WebGPU context returns `null` from `getContext('webgl2')` and `getContext('2d')`, blocking the fallback renderer:

```js
const context = canvas.getContext('webgpu');
context.configure({ device, format: presentationFormat });
```

## Record the render bundle

Record the bundle once, outside the animation loop:

- **Match the render pass:** Encoder `colorFormats`, `depthStencilFormat`, and `sampleCount` must match the executing pass. If its depth or stencil attachment is read-only, set `depthReadOnly` or `stencilReadOnly` to `true` in the bundle; otherwise `executeBundles()` reports a validation error.
- **Set all state inside the bundle:** A bundle inherits no pipeline, bind groups, or vertex and index buffers from the render pass. Viewport, scissor, blend constant, and stencil reference cannot be recorded; the bundle uses render pass values.
- **Share bind groups across pipelines:** With `layout: 'auto'`, each pipeline gets separate bind group layouts and cannot use another's bind groups. To bind shared camera data once for all pipelines, use one explicit `GPUPipelineLayout`.
- **Check for errors:** `finish()` does not throw. An invalid bundle reports a validation error, so record it in an error scope.

This example binds shared camera uniforms at `@group(0)` and per-object uniforms at `@group(1)`. Sort by pipeline and mesh so state changes only when needed:

```js
async function recordSceneBundle(device, format, cameraBindGroup, objects) {
  device.pushErrorScope('validation');
  const encoder = device.createRenderBundleEncoder({
    colorFormats: [format],
    // Add depthStencilFormat and sampleCount if the render pass uses them.
  });
  encoder.setBindGroup(0, cameraBindGroup); // Shared camera uniforms

  let pipeline = null;
  let mesh = null;
  for (const object of objects) { // Sorted by pipeline, then mesh
    if (object.pipeline !== pipeline) {
      pipeline = object.pipeline;
      encoder.setPipeline(pipeline);
    }
    if (object.mesh !== mesh) {
      mesh = object.mesh;
      encoder.setVertexBuffer(0, mesh.vertexBuffer);
    }
    encoder.setBindGroup(1, object.bindGroup); // Per-object uniforms
    encoder.draw(mesh.vertexCount);
  }

  const bundle = encoder.finish();
  if (await device.popErrorScope()) return null; // Use the fallback renderer
  return bundle;
}
```

## Draw the bundle every frame

Each frame, write changed data into buffers the bundle uses, then replay it. `executeBundles()` clears render pass pipeline, bind groups, and vertex and index buffers; set them again before any regular draw call after it in the same pass:

```js
function renderFrame() {
  // Changing buffer contents doesn't require re-recording the bundle.
  device.queue.writeBuffer(cameraUniformBuffer, 0, cameraMatrixData);

  const commandEncoder = device.createCommandEncoder();
  const renderPass = commandEncoder.beginRenderPass({
    colorAttachments: [{
      view: context.getCurrentTexture().createView(),
      clearValue: { r: 0.05, g: 0.08, b: 0.14, a: 1 },
      loadOp: 'clear',
      storeOp: 'store',
    }],
  });

  renderPass.executeBundles([sceneBundle]); // Replays every recorded draw call

  // A regular draw call after the bundle must set its state again.
  renderPass.setPipeline(highlightPipeline);
  renderPass.setBindGroup(0, cameraBindGroup);
  renderPass.setBindGroup(1, selectionBindGroup);
  renderPass.setVertexBuffer(0, selectionMesh.vertexBuffer);
  renderPass.draw(selectionMesh.vertexCount);

  renderPass.end();
  device.queue.submit([commandEncoder.finish()]);
}
```

## Update the scene without re-recording every frame

Creating a bundle encoder every frame defeats bundles. Re-record only when recorded commands or resources change:

- Objects are added, removed, reordered, or switch mesh, pipeline, or bind group.
- A buffer, texture, or bind group in the bundle is replaced or destroyed.
- Color format, depth-stencil format, or sample count changes.
- Device loss (new device created).

No new bundle needed for:

- New transforms, colors, or camera matrices via `device.queue.writeBuffer()` into existing bundle buffers.
- Canvas resize: viewport and scissor come from the render pass. Recreate depth or multisampled textures at the new size with the same format and sample count.

## Cull objects on the GPU

With a moving camera, a compute shader tests every object against the view frustum and builds the visible list on the GPU. An indirect draw reads its instance count from a GPU buffer. Draw commands stay unchanged each frame and fit in a render bundle:

- Create the draw arguments buffer with `GPUBufferUsage.INDIRECT | GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST`; fill the mesh index count once.
- Reset the instance count to 0 before the compute pass each frame.
- Use one indirect draw with its own arguments per mesh. Core WebGPU has no multi-draw-indirect call.
- Keep `firstInstance` at 0: non-zero requires `indirect-first-instance`. Look up each object through the visible list instead.

```wgsl
struct Bounds { center: vec3f, radius: f32 };
struct DrawArgs { // Layout read by drawIndexedIndirect()
  indexCount: u32,
  instanceCount: atomic<u32>,
  firstIndex: u32,
  baseVertex: i32,
  firstInstance: u32,
};

@group(0) @binding(0) var<storage, read> bounds: array<Bounds>;
@group(0) @binding(1) var<uniform> planes: array<vec4f, 6>; // Camera frustum planes
@group(0) @binding(2) var<storage, read_write> visible: array<u32>;
@group(0) @binding(3) var<storage, read_write> args: DrawArgs;

@compute @workgroup_size(64)
fn cull(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  if (i >= arrayLength(&bounds)) { return; }
  for (var p = 0u; p < 6u; p++) {
    if (dot(planes[p].xyz, bounds[i].center) + planes[p].w < -bounds[i].radius) { return; }
  }
  visible[atomicAdd(&args.instanceCount, 1u)] = i;
}
```

The vertex shader reads the object index with `visible[instanceIndex]` (`instanceIndex` is `@builtin(instance_index)`). Declare the list read-only: vertex shaders cannot use writable storage buffers. Do not copy the compute shader `read_write` declaration:

```wgsl
@group(0) @binding(0) var<storage, read> visible: array<u32>; // In the vertex shader
```

The bundle records `setIndexBuffer()` before `drawIndexedIndirect()`. Each frame, JavaScript writes new frustum planes, runs the compute pass, and replays the bundle containing `drawIndexedIndirect(argsBuffer, 0)`:

```js
device.queue.writeBuffer(planesBuffer, 0, frustumPlanes);
device.queue.writeBuffer(argsBuffer, 4, new Uint32Array([0])); // Reset instanceCount

const commandEncoder = device.createCommandEncoder();
const cullPass = commandEncoder.beginComputePass();
cullPass.setPipeline(cullPipeline);
cullPass.setBindGroup(0, cullBindGroup);
cullPass.dispatchWorkgroups(Math.ceil(objectCount / 64));
cullPass.end();

const renderPass = commandEncoder.beginRenderPass(renderPassDescriptor);
renderPass.executeBundles([sceneBundle]); // Draws only the visible objects
renderPass.end();
device.queue.submit([commandEncoder.finish()]);
```

## Handle GPU errors and device loss

GPU setup/execution can fail after detection. Most WebGPU calls do not throw: `createBuffer()`, `createBindGroup()`, encoder commands (`dispatchWorkgroups()`, `draw()`), and `submit()` report errors to error scopes or `uncapturederror`, returning silently invalid objects. Invalid submits drop; `mapAsync()` may resolve stale/zeroed data. Exception: `device.queue.writeBuffer()` throws `OperationError` when byte count is not a multiple of 4, so `f16` needs padding. Use the fallback (CPU code for computations, another renderer for graphics), not the result:

- **Setup fails:** `createGpuDevice()` returns `null`, `createComputePipelineAsync()` or `createRenderPipelineAsync()` rejects, or buffer/bind group creation reports an error scope error.
- **Data exceeds device limits:** Buffers over `maxBufferSize` or bindings over `maxStorageBufferBindingSize` fail validation. Check sizes first.
- **The GPU runs out of memory:** Allocation failures report as `GPUOutOfMemoryError` through an `'out-of-memory'` error scope.
- **A run fails:** Wrap each run's `encoder.finish()` and `submit()` in a `'validation'` error scope; invalid commands report at finish. Discard the result on error. `mapAsync()` rejects if the device is lost; `popErrorScope()` resolves to `null`.
- **An error escapes every scope:** It reports to `uncapturederror`.
- **The device is lost** (driver reset or GPU process crash): `device.lost` resolves. Switch to the fallback, or create a new device with a new adapter.

```js
// Setup: check limits, then capture allocation and validation errors.
const maxBytes = Math.min(device.limits.maxBufferSize, device.limits.maxStorageBufferBindingSize);
if (data.byteLength > maxBytes) return useFallback();

device.pushErrorScope('out-of-memory');
device.pushErrorScope('validation');
const dataBuffer = device.createBuffer({
  size: data.byteLength,
  usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
});
const validationError = await device.popErrorScope(); // Scopes pop in reverse order
const oomError = await device.popErrorScope();
if (validationError || oomError) return useFallback();
device.queue.writeBuffer(dataBuffer, 0, data); // Write only to a buffer known to be valid

// Each run: an invalid command buffer is dropped without an exception.
device.pushErrorScope('validation');
device.queue.submit([encoder.finish()]);
if (await device.popErrorScope()) return useFallback();

// Errors outside any error scope, and device loss. One failure can trigger several of
// these (a single invalid pass reports errors from both finish() and submit()), so react
// only while this device is still the active one.
device.addEventListener('uncapturederror', () => {
  if (gpu?.device === device) useFallback();
});
device.lost.then((info) => {
  if (info.reason !== 'destroyed' && gpu?.device === device) useFallback();
});
```

Here `gpu` holds active GPU resources. `useFallback()` switches to the fallback, destroys the device, and sets `gpu` to `null`. Make it idempotent, e.g. with an active-fallback flag.

A render bundle works only with its recording device. After device loss, create a new device, pipelines, buffers, and bind groups, then record bundles again. To switch a WebGPU canvas to the fallback renderer, replace it with a new `<canvas>`.

## Verify before finishing

Test the result. Check each item; fix and re-test failures:

- **No WebGPU:** If WebGPU is unavailable or `requestAdapter()` resolves to `null`, the scene uses the fallback renderer.
- **Setup failure:** If `requestDevice()` or pipeline creation fails, the page shows the fallback renderer, not a loading state.
- **Data updates:** Position or color changes with `writeBuffer()` appear without re-recording the bundle.
- **Scene changes:** Adding or removing objects re-records the bundle once, not every frame.
- **GPU culling:** With GPU culling, only inside objects are drawn, following the camera without a JavaScript object loop.
- **Frame time:** Per-frame JavaScript time with realistic object counts is lower than with regular draw calls.
- **Accessibility:** The canvas has a text alternative (e.g. `role="img"` with `aria-label`), and continuous animation stops when `prefers-reduced-motion: reduce` matches.

## Alternative solutions

Some open-source engines use these WebGPU features and render with WebGL 2 when WebGPU is unavailable:

- **Babylon.js** (3D): Snapshot rendering records the scene into render bundles; compute shaders can update or cull instances.
- **PixiJS** (2D): Its WebGPU renderer records static scene parts into bundles.
- **PlayCanvas** (3D): Indirect draws with compute shader-written arguments, for GPU culling and GPU-updated instances.
- **Three.js** (3D): `BundleGroup` in its WebGPU renderer records contained objects into a bundle; compute shaders can write indirect draw arguments.

If the app uses one of these engines, use its feature support instead of recording bundles or culling shaders. Apply native-path practices: keep recorded objects stable, update data instead of re-recording, and keep a fallback.

## Fallback strategies

### WebGPU fallback

Browser support for WebGPU: Limited availability.
Supported by: Chrome 144 (Jan 2026), Edge 144 (Jan 2026), and Safari 26 (Sep 2025).
Unsupported in: Firefox.

If `'gpu' in navigator` is false, `requestAdapter()` resolves to `null`, or GPU setup/rendering fails, draw with WebGL 2. Losses depend on the scene:

- **Many copies of one mesh:** Nothing. Draw with `gl.drawArraysInstanced()` or `gl.drawElementsInstanced()`.
- **Thousands of different objects:** WebGL 2 lacks render bundles, so JavaScript issues every draw call each frame. Reduce calls: sort by material, merge static same-material meshes into one buffer, and instance repeated meshes. `WEBGL_multi_draw`, where available, draws several ranges in one call.
- **Instances updated on the GPU:** Update instance data in JavaScript and upload with `gl.bufferSubData()` each frame, or compute with transform feedback.
- **GPU culling:** WebGL 2 lacks compute and indirect draws. Cull on the CPU, e.g. against a bounding-volume hierarchy, and draw only visible objects. To free the main thread, render from a worker with `OffscreenCanvas`.

For static 2D layers, and last resort without WebGL 2, use 2D canvas with a cached layer: draw once to an offscreen canvas (`OffscreenCanvas` or non-page `<canvas>`), then copy to the visible canvas with one `drawImage()` call. Redraw only when the layer changes; this fails for per-frame-changing layers.

The scene stays visible in fallback, at a lower frame rate for large scenes.

```js
function createLayerCache(width, height, drawLayer) {
  const cache = new OffscreenCanvas(width, height);
  drawLayer(cache.getContext('2d')); // Draw thousands of shapes once
  return cache;
}

// Redraw the visible canvas only when the scene or the layer changes.
function drawFromCache(ctx, cache) {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.drawImage(cache, 0, 0);
}
```

### `WEBGL_multi_draw` fallback

Browser support for WEBGL_multi_draw WebGL extension: Limited availability.
Supported by: Chrome 86 (Oct 2020), Edge 86 (Oct 2020), and Safari 15 (Sep 2021).
Unsupported in: Firefox.

If `gl.getExtension('WEBGL_multi_draw')` returns `null`, use `gl.drawElements()` per draw, or `gl.drawElementsInstanced()` for repeated meshes.
