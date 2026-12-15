# Running parallel computations on the GPU

For hundreds of thousands of values per step (e.g., physics simulation, matrix multiplication, Monte Carlo), JavaScript loops block rendering and Web Workers are CPU-core-limited. WebGPU compute shaders run the calculation on thousands of GPU threads in parallel.

> [!NOTE]
> To run neural network layers or custom machine learning models, including `f16` storage, see `custom-ml-model-inference` (via `npx -y modern-web-guidance@latest retrieve "custom-ml-model-inference"`).

## Choose where to run the computation

- WebGPU compute shaders (this guide): heavy arithmetic per value over large datasets (e.g., matrix multiplication, N-body/particle simulation, Monte Carlo, image-sized grids). Keeping results on the GPU between steps benefits most.
- Web Worker, optionally WebAssembly SIMD: light per-element work (e.g., array scaling/normalization), small datasets, or calculations needing every-step results. GPU copy/readback fixed cost can exceed CPU time.

Measure both paths with realistic data sizes. Keep data on the GPU across iterations; read back only needed values.

## Create the GPU device

Request a new adapter for each device, including after device loss: an adapter creates only one device.

- `requestAdapter()` resolves to `null` when no suitable GPU exists. `requestDevice()` can reject, e.g., for unsupported features or limits. Treat both as "use the fallback".
- Request only optional features/limits your app uses. A device enforces exact creation limits, so minimal requests give identical validation errors everywhere, not development-machine limits. Higher limits can also cost performance.
- Request `shader-f16` only when the app uses `f16` and the adapter supports it; unsupported feature requests make `requestDevice()` reject.
- Defaults `maxStorageBufferBindingSize` (128 MiB) and `maxBufferSize` (256 MiB) suffice for most apps. Request larger limits only when needed, up to adapter support.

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

For more resources (e.g., GPU-maximum datasets), request adapter maximums. Check `device.limits` before allocating; maximums vary by device:

```js
const device = await adapter.requestDevice({
  requiredLimits: {
    maxBufferSize: adapter.limits.maxBufferSize,
    maxStorageBufferBindingSize: adapter.limits.maxStorageBufferBindingSize,
  },
});
```

This guide uses `f32`, not `f16`. Request larger buffer limits only when data exceeds the default 128 MiB storage buffer binding:

```js
const DEFAULT_MAX_BINDING_BYTES = 128 * 1024 * 1024;
const gpu = await createGpuDevice({ largeBuffers: dataByteLength > DEFAULT_MAX_BINDING_BYTES });
```

## Write the compute shader

Each invocation computes one output value. Pass element count in a uniform buffer and skip past-the-end invocations (the last workgroup is usually partial). This example advances a damped spring per element:

```js
const WORKGROUP_SIZE = 64; // Use one constant for the shader and the dispatch

const module = device.createShaderModule({
  code: `
    struct Params { count: u32 };

    @group(0) @binding(0) var<uniform> params: Params;
    @group(0) @binding(1) var<storage, read> inputData: array<f32>;
    @group(0) @binding(2) var<storage, read_write> outputData: array<f32>;

    @compute @workgroup_size(${WORKGROUP_SIZE})
    fn main(@builtin(global_invocation_id) id: vec3u, @builtin(num_workgroups) groups: vec3u) {
      let i = id.x + id.y * groups.x * ${WORKGROUP_SIZE}u; // 2D dispatch, see below
      if (i >= params.count) { return; } // Skip the partial last workgroup
      var x = inputData[i]; // Example: initial spring displacement
      var v = 0.0;
      for (var n = 0; n < 100; n++) {
        v += (-4.0 * x - 0.5 * v) * 0.01;
        x += v * 0.01;
      }
      outputData[i] = x;
    }
  `,
});

const pipeline = await device.createComputePipelineAsync({
  layout: 'auto',
  compute: { module, entryPoint: 'main' },
});
```

Choose the workgroup size:

- 64 for 1D data: good start. It is a multiple of the 32- or 64-thread execution width of most GPUs and within default limits.
- 8×8 or 16×16 for 2D grids (e.g., images, matrices): `@workgroup_size(8, 8)`.
- Tune by measurement. Memory-bound kernels often run well at 128 or 256; kernels using `var<workgroup>` shared memory may need smaller workgroups.

Workgroup sizes up to 256 invocations total (64 in z) work on every device without checks (default limits). Larger sizes need higher `maxComputeInvocationsPerWorkgroup` and `maxComputeWorkgroupSize*` limits, which not every adapter supports.

A single dispatch dimension allows at most 65,535 workgroups (`maxComputeWorkgroupsPerDimension`), about 4.19 million elements at size 64; larger 1D dispatch is a validation error. For any element count, dispatch in 2D and compute the index from both (as above):

```js
// Workgroup counts for a 2D dispatch that covers `count` elements.
function workgroupCounts(count) {
  const groups = Math.ceil(count / WORKGROUP_SIZE);
  const groupsX = Math.min(groups, device.limits.maxComputeWorkgroupsPerDimension);
  return [groupsX, Math.ceil(groups / groupsX)];
}
```

## Create buffers once

Create buffers and bind group once when the GPU path starts; reuse them every run. A storage buffer cannot be mapped for JS because a `MAP_READ` buffer can have no other usage except `COPY_DST`. Create a separate staging buffer for results:

```js
const bytes = count * 4; // f32 values: always a multiple of 4 bytes
const paramsBuffer = device.createBuffer({ size: 4, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
const inputBuffer = device.createBuffer({ size: bytes, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
const outputBuffer = device.createBuffer({ size: bytes, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC });
const stagingBuffer = device.createBuffer({ size: bytes, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });

device.queue.writeBuffer(paramsBuffer, 0, new Uint32Array([count]));

const bindGroup = device.createBindGroup({
  layout: pipeline.getBindGroupLayout(0),
  entries: [
    { binding: 0, resource: { buffer: paramsBuffer } },
    { binding: 1, resource: { buffer: inputBuffer } },
    { binding: 2, resource: { buffer: outputBuffer } },
  ],
});
```

Wrap setup in error scopes, as in [Handle GPU errors and device loss](#handle-gpu-errors-and-device-loss). Buffers and `params.count` are sized for one count; when count changes, destroy old buffers and create new buffers, bind group, and `params.count`.

## Run the computation and read results back

For each run: write input, dispatch, copy output to staging buffer, map it. `unmap()` detaches the mapped range, so copy or process values first:

```js
async function runOnGpu(input) {
  device.queue.writeBuffer(inputBuffer, 0, input); // Only the input changes per run
  device.pushErrorScope('validation');
  const encoder = device.createCommandEncoder();
  const pass = encoder.beginComputePass();
  pass.setPipeline(pipeline);
  pass.setBindGroup(0, bindGroup);
  pass.dispatchWorkgroups(...workgroupCounts(input.length)); // groupsX, groupsY
  pass.end();
  encoder.copyBufferToBuffer(outputBuffer, 0, stagingBuffer, 0, input.byteLength);
  device.queue.submit([encoder.finish()]);
  if (await device.popErrorScope()) throw new Error('GPU run failed validation');

  await stagingBuffer.mapAsync(GPUMapMode.READ);
  const result = new Float32Array(stagingBuffer.getMappedRange().slice(0));
  stagingBuffer.unmap();
  return result;
}
```

- Run one computation at a time per staging buffer. `mapAsync()` fails while the buffer is mapped or mapping. For continuous readback, rotate two or more staging buffers.
- Skip readback when CPU values are unneeded. E.g., a particle simulation can bind the same storage buffer as vertex data by adding `GPUBufferUsage.VERTEX` to its usage.
- Read back only needed values, e.g., a GPU-computed summary, not the full array.

## Run the computation off the main thread

Run device creation, uploads, and readback in a dedicated module Worker to keep input, scrolling, and rendering responsive. WebGPU works in workers. Create GPU resources on first request; fall back to CPU when the GPU path is unavailable or fails:

```js
// main.js
const worker = new Worker(new URL('./compute-worker.js', import.meta.url), { type: 'module' });
worker.addEventListener('message', ({ data }) => (data.error ? showError(data.error) : showResult(data.result)));
runButton.addEventListener('click', () => {
  const input = readInputValues(); // A new Float32Array for every run
  worker.postMessage({ input }, [input.buffer]); // Transfer instead of copying
});
```

```js
// compute-worker.js
let gpu; // GPU resources (undefined until the first run), or null for the CPU fallback
let queue = Promise.resolve();

self.addEventListener('message', ({ data }) => {
  // Run one computation at a time: the staging buffer can't be mapped twice at once.
  // The catch keeps the queue running after a failed run.
  queue = queue.then(() => compute(data.input)).catch((error) => {
    self.postMessage({ error: error.message });
  });
});

async function compute(input) {
  if (gpu === undefined) {
    gpu = await setUpGpu(input.length); // createGpuDevice(), pipeline, buffers, and bind group, or null
  } else if (gpu && gpu.count !== input.length) {
    gpu.resize(input.length); // New buffers, bind group, and params.count for the new size
  }
  let result = null;
  if (gpu) {
    try {
      result = await gpu.run(input); // runOnGpu() from the previous section
    } catch {
      gpu.device.destroy(); // Release GPU memory, and stop using the GPU path
      gpu = null;
    }
  }
  result ??= computeOnCpu(input); // See "WebGPU fallback"
  self.postMessage({ result }, [result.buffer]);
}
```

## Handle GPU errors and device loss

GPU setup/execution can fail after detection. Most WebGPU calls do not throw: `createBuffer()`, `createBindGroup()`, encoder commands (`dispatchWorkgroups()`, `draw()`), and `submit()` report validation/out-of-memory errors to error scopes or `uncapturederror`, returning silently invalid objects. Invalid submits drop; `mapAsync()` may resolve stale or zeroed data. Exception: `device.queue.writeBuffer()` throws `OperationError` for byte counts not divisible by 4 (hence `f16` padding). On failure, use the fallback (CPU for computations, another renderer for graphics), not the result:

- Setup fails: `createGpuDevice()` returns `null`, `createComputePipelineAsync()`/`createRenderPipelineAsync()` rejects, or an error scope around buffer/bind group creation reports an error.
- Data exceeds device limits: buffers over `maxBufferSize`, or bindings over `maxStorageBufferBindingSize`, produce a validation error. Check sizes before allocating.
- The GPU runs out of memory: allocation failures report as `GPUOutOfMemoryError` through an `'out-of-memory'` error scope.
- A run fails: wrap each run's `encoder.finish()` and `submit()` in a `'validation'` error scope; invalid encoder commands report at finish. Discard the result if the scope reports an error. `mapAsync()` rejects on device loss; `popErrorScope()` then resolves to `null`.
- An error escapes every scope: it reports to the `uncapturederror` event.
- Device loss (driver reset or GPU process crash): `device.lost` resolves. Switch to the fallback, or create a new device with a new adapter.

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

Here, `gpu` holds active GPU resources after setup. `useFallback()` switches to fallback, destroys the device, and sets `gpu` to `null`. Make it idempotent, e.g., with an active-fallback flag.

## Verify before finishing

Test the result. Check each item; fix and re-test failures:

- No WebGPU: with WebGPU unavailable or `requestAdapter()` null, calculation still produces CPU results.
- Correctness: GPU results match CPU fallback within floating-point tolerance, including counts not divisible by workgroup size.
- Repeated runs: repeated calculations work and reuse device, pipeline, and buffers.
- Responsiveness: page keeps responding to input during calculation.

## Alternative solutions

With WebGPU, libraries include Babylon.js/Three.js (compute shaders in rendering engines), TensorFlow.js (tensor/matrix operations), and TypeGPU (typed WebGPU in TypeScript). Choose by project needs: use an existing rendering engine's compute support so compute and rendering share one device and buffers; use a tensor library for tensor operations (e.g., matrix multiplication, element-wise math). With any library, check for a non-null adapter, run in a Worker, reuse resources across runs, and keep a CPU fallback.

## Fallback strategies

### WebGPU fallback

WebGPU: Limited availability.
Supported: Chrome 144 (Jan 2026), Edge 144 (Jan 2026), and Safari 26 (Sep 2025).
Unsupported: Firefox.

When `'gpu' in navigator` is false, `requestAdapter()` is `null`, or GPU setup/run fails, run the same calculation on CPU in the Worker (available but slower for large datasets). For heavy calculations, compile the CPU path to WebAssembly with SIMD. Results are comparable but not always bit-identical due to floating-point order and precision.

```js
function computeOnCpu(input) {
  const output = new Float32Array(input.length);
  for (let i = 0; i < input.length; i++) {
    let x = input[i];
    let v = 0;
    for (let n = 0; n < 100; n++) {
      v += (-4 * x - 0.5 * v) * 0.01;
      x += v * 0.01;
    }
    output[i] = x;
  }
  return output;
}
```

### Module workers

JavaScript modules in workers: Widely available, Baseline since 2023-06-06.
Supported: Chrome 80 (Feb 2020), Edge 80 (Feb 2020), Firefox 114 (Jun 2023), and Safari 15 (Sep 2021).

If your Baseline target excludes module workers, build the worker as a classic script (e.g., using your bundler's worker output format) without `{ type: 'module' }`. In classic workers, load dependencies with `importScripts()`, not `import`.

### WebAssembly SIMD

Fixed-width SIMD (WebAssembly): Widely available, Baseline since 2023-03-27.
Supported: Chrome 91 (May 2021), Edge 91 (May 2021), Firefox 89 (Jun 2021), and Safari 16.4 (Mar 2023).

If you compile the CPU fallback to WebAssembly with SIMD and your Baseline target excludes it, build a second non-SIMD module and load it when the browser cannot validate SIMD:

```js
// A tiny module that uses one SIMD instruction: validation fails without SIMD support.
const simdTest = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]);
const wasmUrl = WebAssembly.validate(simdTest) ? 'compute-simd.wasm' : 'compute.wasm';
```

The plain JavaScript loop in "WebGPU fallback" is also a valid fallback.
