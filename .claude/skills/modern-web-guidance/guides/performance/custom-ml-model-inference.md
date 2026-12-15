# Running custom machine learning models in the browser

Running your own model weights in browser keeps user data on device and removes server inference costs. Use this guide when your app ships its own model or layers, e.g. classifier head on embeddings, small vision or audio model, or custom neural network layer.

> [!NOTE]
> If browser-provided model covers task and your users' browsers support it, skip shipping weights. For summarizing, translating, language detection, or general prompting, see `summarizer` (via `npx -y modern-web-guidance@latest retrieve "summarizer"`), `translator` (via `npx -y modern-web-guidance@latest retrieve "translator"`), `language-detection` (via `npx -y modern-web-guidance@latest retrieve "language-detection"`), and `language-model` (via `npx -y modern-web-guidance@latest retrieve "language-model"`). For general-purpose GPU math is not neural network, see `data-parallel-computation` (via `npx -y modern-web-guidance@latest retrieve "data-parallel-computation"`).

## Choose how to run the model

- **WebGPU compute shaders (this guide):** models and layers you define yourself, e.g. dense (fully connected) layers, small multilayer perceptrons, classifier heads, similarity scoring, or custom operators. You control weight format, precision, and fallback.
- **An ML runtime with a WebGPU backend:** standard architectures exported from a training framework, such as transformers, convolutional networks, or speech models with dozens of operator types. Writing and maintaining WGSL kernels for every operator may be impractical. See [Alternative solutions](#alternative-solutions).

To decide, ask whether model uses only few operators can write as compute shaders. If yes, use WebGPU directly. For large standard architecture, use runtime.

WebGPU provides compute shaders, general-purpose storage buffers, workgroup shared memory, and optional 16-bit floating-point (`f16`) shader arithmetic efficient neural network inference relies on.

## Create the GPU device

Create device only when user asks for feature. Request new adapter each time you create device, including after device loss: one adapter creates only one device.

- `requestAdapter()` resolves to `null` when no suitable GPU is available. `requestDevice()` can reject, e.g. when requested features or limits are unsupported. In both cases, use fallback.
- Request only optional features and limits your app uses. Device enforces exact limits it was created with. Requesting only what you need gives same validation errors on every device, not differences from development-machine limits. Higher limits can cost performance on some devices.
- Request `shader-f16` only when app uses `f16` and adapter supports it. Requesting unsupported feature makes `requestDevice()` reject.
- Default `maxStorageBufferBindingSize` (128 MiB) and `maxBufferSize` (256 MiB) suffice for most apps. Request larger limits only when data needs them, and no more than adapter supports.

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

For more resources, e.g. to process datasets as large as GPU allows, request adapter maximums. Check `device.limits` first, because maximums differ between devices:

```js
const device = await adapter.requestDevice({
  requiredLimits: {
    maxBufferSize: adapter.limits.maxBufferSize,
    maxStorageBufferBindingSize: adapter.limits.maxStorageBufferBindingSize,
  },
});
```

This guide stores weights as `f16` when supported, so it requests `f16`. Small models fit default buffer limits; pass `largeBuffers: true` only when largest weight buffer exceeds 128 MiB:

```js
const gpu = await createGpuDevice({ f16: true, largeBuffers: false });
if (!gpu) return useCpuFallback();
const { device, supportsF16 } = gpu;
```

## Choose `f16` or `f32` precision

- **`f16` (half precision):** half memory and memory bandwidth of `f32`, and faster arithmetic on GPUs with native `f16` support. Range is about ±65,504 with roughly 3 decimal digits of precision.
- **`f32` (single precision):** about 7 decimal digits and much wider range.

`f16` requires `shader-f16`. Summing hundreds of `f16` values loses accuracy, so accumulate long sums in `f32` even when storing data as `f16`.

**Recommendation:**

- Use `f16` to store weights and inputs; it suffices for most inference.
- Use `f32` when GPU lacks `shader-f16`, for values outside `f16` range or needing more precision, and for accumulating long sums.

If you publish weight files in both precisions, download `f16` file only when `supportsF16` is true, halving download.

## Load and cache model weights

Weight files can be tens to hundreds of megabytes. Choose when to download:

- **On-demand loading:** when model powers feature only some users use, download weights on first use.
- **Default loading:** when model is central, start download early, e.g. after page load or while idle, so it is ready when needed. Show progress for large files.

Store weights with Cache API so later visits don't download them again.

## Upload weights to GPU buffers

Upload static weights once. For each inference call, write only new input.

`writeBuffer()` byte counts and storage buffer bindings must be multiples of 4 bytes. `f32` values are always aligned, but odd-length `f16` arrays are not, so pad by one element:

```js
// Converts f32 values to the GPU storage format, padded to a multiple of 4 bytes.
function toGpuArray(float32Values, supportsF16) {
  if (!supportsF16) return float32Values;
  const length = float32Values.length + (float32Values.length % 2);
  if (typeof Float16Array !== 'function') {
    return toHalfBits(float32Values, length); // See "`Float16Array` fallback"
  }
  const half = new Float16Array(length);
  half.set(float32Values); // Converts each value to f16
  return half;
}

function createStorageBuffer(device, data) {
  const buffer = device.createBuffer({
    size: data.byteLength,
    usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
  });
  device.queue.writeBuffer(buffer, 0, data);
  return buffer;
}
```

## Run the inference kernel

This dense layer computes `output = ReLU(W · x + b)`. It reads `f16` or `f32` values through type alias and accumulates in `f32`, as recommended above. Uniform struct is padded to 16 bytes to match 16-byte uniform buffer:

```js
function createDenseLayerModule(device, supportsF16) {
  const header = supportsF16 ? 'enable f16;\nalias wtype = f16;' : 'alias wtype = f32;';
  return device.createShaderModule({
    code: `
      ${header}
      struct Dims { inputSize: u32, outputSize: u32, _pad0: u32, _pad1: u32 };

      @group(0) @binding(0) var<uniform> dims: Dims;
      @group(0) @binding(1) var<storage, read> weights: array<wtype>;
      @group(0) @binding(2) var<storage, read> inputVec: array<wtype>;
      @group(0) @binding(3) var<storage, read> biasVec: array<wtype>;
      @group(0) @binding(4) var<storage, read_write> outputVec: array<f32>;

      @compute @workgroup_size(64)
      fn main(@builtin(global_invocation_id) id: vec3u) {
        let row = id.x;
        if (row >= dims.outputSize) { return; } // Guard the last partial workgroup
        var sum = f32(biasVec[row]);
        let rowOffset = row * dims.inputSize;
        for (var col = 0u; col < dims.inputSize; col++) {
          sum += f32(weights[rowOffset + col]) * f32(inputVec[col]);
        }
        outputVec[row] = max(0.0, sum);
      }
    `,
  });
}

// Uniform buffer: [inputSize, outputSize, padding, padding]
const dimsBuffer = device.createBuffer({ size: 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
device.queue.writeBuffer(dimsBuffer, 0, new Uint32Array([inputSize, outputSize, 0, 0]));
```

This kernel is for first network layer. For later layers, read `inputVec` as `f32`, because each layer writes `f32` output. Skip ReLU on output layer, e.g. with `relu` flag in `Dims` and `select(sum, max(0.0, sum), dims.relu == 1u)`.

Dispatch `Math.ceil(outputSize / 64)` workgroups and copy `outputVec` to a `MAP_READ` staging buffer. Wrap `encoder.finish()` and `submit()` in a `'validation'` error scope, as in [Handle GPU errors and device loss](#handle-gpu-errors-and-device-loss), and throw if `popErrorScope()` reports an error. Otherwise `mapAsync()` resolves with zeroed or stale data, and the caller never switches to the CPU fallback. Read the result with `await stagingBuffer.mapAsync(GPUMapMode.READ)`.

This kernel computes one output row per thread. For large matrix multiplications, tile inputs into `var<workgroup>` shared memory so each workgroup reuses loaded values.

## Run inference off the main thread

Run weight loading and inference in dedicated module Worker so input, scrolling, and rendering stay responsive. WebGPU and Cache API work in workers. Load model on first request, not at worker start:

```js
// main.js
const worker = new Worker(new URL('./inference-worker.js', import.meta.url), { type: 'module' });
worker.addEventListener('message', ({ data }) => renderResult(data.output));
runButton.addEventListener('click', () => worker.postMessage({ type: 'infer', input }));
```

```js
// inference-worker.js
let modelPromise = null; // Weights, plus the GPU resources or null for the CPU fallback
let queue = Promise.resolve();

self.addEventListener('message', ({ data }) => {
  if (data.type !== 'infer') return;
  // Run one inference at a time: the staging buffer can't be mapped twice at once.
  queue = queue.then(() => infer(data.input));
});

async function infer(input) {
  modelPromise ??= loadModel(); // Weights, device, and pipeline: created once, on demand
  try {
    const model = await modelPromise;
    let output = null;
    if (model.gpu) {
      try {
        output = await model.gpu.run(input);
      } catch {
        model.gpu.device.destroy(); // Release GPU memory, and stop using the GPU path
        model.gpu = null;
      }
    }
    output ??= runOnCpu(model.weights, input); // denseLayerOnCpu() for each layer
    self.postMessage({ type: 'result', output });
  } catch (err) {
    modelPromise = null; // Loading the weights failed: allow a retry
    self.postMessage({ type: 'error', message: err.message });
  }
}
```

`loadModel()` returns `gpu: null` when GPU path is unavailable, so failed GPU setup does not prevent CPU inference.

## Handle GPU errors and device loss

GPU setup and execution can fail after detection succeeds. Most WebGPU calls don't throw: `createBuffer()`, `createBindGroup()`, encoder commands e.g. `dispatchWorkgroups()` or `draw()`, and `submit()` report validation and out-of-memory errors to error scopes or device's `uncapturederror` event, and return silently invalid objects. Invalid submit is dropped, and `mapAsync()` can still resolve with stale or zeroed data. One exception: `device.queue.writeBuffer()` throws `OperationError` when byte count is not multiple of 4, which is why `f16` data needs padding. In each case, switch to fallback (CPU implementation for computations, or another renderer for graphics), not result:

- **Setup fails:** `createGpuDevice()` returns `null`, `createComputePipelineAsync()` or `createRenderPipelineAsync()` rejects, or error scope around buffer and bind group creation reports error.
- **Data exceeds device limits:** buffers larger than `maxBufferSize`, or bindings larger than `maxStorageBufferBindingSize`, cause validation error. Check sizes before allocating.
- **GPU runs out of memory:** allocation failures report as `GPUOutOfMemoryError` through `'out-of-memory'` error scope.
- **Run fails:** wrap each run's `encoder.finish()` and `submit()` in `'validation'` error scope, because invalid encoder commands report when encoder finishes. Discard result if scope reports error. `mapAsync()` rejects if device is lost, and `popErrorScope()` then resolves to `null`.
- **Error escapes every scope:** it reports to `uncapturederror` event.
- **Device is lost** (driver reset or GPU process crash): `device.lost` resolves. Switch to fallback, or create device with new adapter.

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

Here `gpu` holds active GPU resources after setup succeeds. `useFallback()` switches to fallback, destroys device, and sets `gpu` to `null`. Make it safe to call more than once, e.g. with flag recording fallback is active.

## Verify before finishing

Test result. Check each item, and fix and re-test any failure:

- **No WebGPU:** with WebGPU unavailable or `requestAdapter()` resolving to `null`, inference still produces CPU results.
- **Precision:** `f16` storage is used only when `shader-f16` is available, and odd-length `f16` arrays are padded.
- **Responsiveness:** page keeps responding to input while weights load and inference runs.
- **On demand:** no weights download before user asks for feature.
- **Caching:** reloading page does not download weights again.

## Alternative solutions

For standard architectures, ML runtime may be more practical than hand-written kernels. Several open-source runtimes run browser models with WebGPU and WebAssembly backends, e.g. MediaPipe, ONNX Runtime Web, TensorFlow.js, Transformers.js, and WebLLM. Choose based on your project's model formats and tasks.

With runtime, apply same practices as native path:

- Select WebGPU only after `requestAdapter()` resolves to non-null adapter; otherwise select WebAssembly.
- Load `f16` or `q4f16` variants only when `shader-f16` is available.
- Run runtime in Web Worker, load model on demand, and cache model files.
- If creating WebGPU session or running inference fails, recreate it with WebAssembly.

## Fallback strategies

### WebGPU fallback

Support for WebGPU: Limited availability.
Supported by: Chrome 144 (Jan 2026), Edge 144 (Jan 2026), and Safari 26 (Sep 2025).
Unsupported in: Firefox.

When `'gpu' in navigator` is false, `requestAdapter()` resolves to `null`, or GPU setup fails, run same layers on CPU in Worker. For larger models, compile CPU path to WebAssembly with SIMD. CPU path produces comparable results.

```js
function denseLayerOnCpu(weights, inputVec, biasVec, inputSize, outputSize) {
  const out = new Float32Array(outputSize);
  for (let row = 0; row < outputSize; row++) {
    let sum = biasVec[row];
    for (let col = 0; col < inputSize; col++) sum += weights[row * inputSize + col] * inputVec[col];
    out[row] = Math.max(0, sum);
  }
  return out;
}
```

### `shader-f16` fallback

When `adapter.features.has('shader-f16')` is false, compile kernel with `alias wtype = f32;` and upload `f32` data, as shown above.

### `Float16Array` fallback

Baseline for Float16Array: Newly available since 2025-04-04.
Supported by: Chrome 135 (Apr 2025), Edge 135 (Apr 2025), Firefox 129 (Aug 2024), and Safari 18.2 (Dec 2024).

If your Baseline target excludes `Float16Array`, convert `f32` values to 16-bit bit patterns in `Uint16Array` and upload instead:

```js
// Converts f32 values to IEEE 754 half-precision bits, padded to a multiple of 4 bytes.
// Truncates the mantissa and flushes values too small for f16 to zero, which is
// acceptable for most GPU data. Unlike Float16Array, NaN becomes Infinity.
function toHalfBits(float32Values, length = float32Values.length + (float32Values.length % 2)) {
  const bits = new Uint16Array(length);
  const u32 = new Uint32Array(new Float32Array(float32Values).buffer);
  for (let i = 0; i < u32.length; i++) {
    const x = u32[i];
    const sign = (x >>> 16) & 0x8000;
    const exp = ((x >>> 23) & 0xff) - 112; // Re-bias the exponent: 127 - 15
    if (exp <= 0) bits[i] = sign; // Too small: signed zero
    else if (exp >= 31) bits[i] = sign | 0x7c00; // Too large: infinity
    else bits[i] = sign | (exp << 10) | ((x >>> 13) & 0x3ff);
  }
  return bits;
}
```

### Module workers

Baseline for JavaScript modules in workers: Widely available since 2023-06-06.
Supported by: Chrome 80 (Feb 2020), Edge 80 (Feb 2020), Firefox 114 (Jun 2023), and Safari 15 (Sep 2021).

If your Baseline target excludes module workers, build worker as classic script, e.g. with your bundler's worker output format, and create it without `{ type: 'module' }`. In classic worker, load dependencies with `importScripts()` instead of `import`.
