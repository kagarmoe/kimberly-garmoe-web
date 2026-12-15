# Compiling C and C++ to WebAssembly with Emscripten

Use Emscripten (`emcc` and `em++`) to compile C and C++ into high-performance
WebAssembly (Wasm) modules for browser.

## 1. Recommended Emscripten Compilation Flags

When compiling and linking with `emcc` or `em++`, use modern modular flags:

- `-sSTRICT`: Enable strict modern Emscripten behavior and disable deprecated
  or legacy compatibility features.
- `-sEXPORT_ES6`: Emit standard ES6 module (`import`/`export`). Implies
  `-sMODULARIZE`, encapsulating generated code from global namespace.
- `-sENVIRONMENT=web` (or `-sENVIRONMENT=worker` for Web Worker only, or
  `-sENVIRONMENT=web,worker` for both): Strip Node.js and shell runtime code
  to minimize bundle size.
- `-sALLOW_MEMORY_GROWTH`: Let WebAssembly linear memory heap grow
  dynamically when allocations exceed initial size.
- `-Werror -Wall`: Treat compiler warnings as errors to catch C/C++ bugs and
  invalid compiler settings early.
- `-O3`, `-Os`, or `-Oz` with `-flto`: In release builds, use `-O3` for
  runtime performance, or `-Os` / `-Oz` for smaller binary payload. Pass
  `-flto` at compile and link for Link-Time Optimization.

### Command-Line Style

Keep `emcc` and `em++` invocations clean, minimal, and consistent:

- **Omit default settings**: Do not pass flags already default in modern
  Emscripten, such as `-sWASM`, or `-sMODULARIZE` with `-sEXPORT_ES6`.
- **Omit `=1` on boolean `-s` flags**: Write `-sSTRICT`, `-sEXPORT_ES6`,
  and `-sALLOW_MEMORY_GROWTH`, not `-sSTRICT=1`, `-sEXPORT_ES6=1`, or
  `-sALLOW_MEMORY_GROWTH=1`.
- **Prefer standard compiler flags over Emscripten-specific ones**: Use
  `-pthread` instead of `-sUSE_PTHREADS`, and `-m64` instead of `-sMEMORY64`.
- **Use simple comma-separated lists**: Pass values without brackets or quotes
  (e.g. `-sEXPORTED_FUNCTIONS=_render,_malloc,_free` and
  `-sEXPORTED_RUNTIME_METHODS=HEAPU8`), not JSON arrays like
  `-sEXPORTED_FUNCTIONS=['_render','_malloc','_free']`.
- **Use response files for long lists**: For a large export list, pass a
  response file (`@filename`) instead of an inline list (e.g.
  `-sEXPORTED_FUNCTIONS=@exported_funcs.txt`).
- **Use separate compilation for multi-file projects**: Compile `.c` / `.cpp`
  to `.o` files (`em++ -c`) before linking the final module, not one
  monolithic invocation.

```bash
# Compile C++ source to an object file
em++ -c renderer.cpp -o renderer.o -O3 -flto -Werror -Wall

# Link into an ES6 WebAssembly module targeting a Web Worker
em++ renderer.o -o renderer.js \
  -O3 -flto \
  -sSTRICT \
  -sEXPORT_ES6 \
  -sENVIRONMENT=worker \
  -sALLOW_MEMORY_GROWTH \
  -sEXPORTED_FUNCTIONS=_render_frame,_malloc,_free \
  -sEXPORTED_RUNTIME_METHODS=HEAPU8
```

### Debug vs. Release Profiles

Keep compile and link flags consistent within each build profile, and never
ship debug information in production:

- **Release builds**: Use `-O3`, `-Os`, or `-Oz` with `-flto` at compile and
  link, and omit `-g` and `-sASSERTIONS`. Add `--closure=1` at link to minify
  JavaScript glue unless a bundler already does.
- **Debug builds**: Use `-g` at compile and `-g`, `-gline-tables-only`, or
  `-gsource-map` at link, with `-sASSERTIONS`. Avoid optimization flags
  (`-O2`, `-O3`, `-Os`, `-Oz`) and `-flto` for fast builds and accurate
  source-level debugging.

## 2. JavaScript-WebAssembly Boundary Efficiency

Avoid high-frequency JavaScript-WebAssembly boundary calls. Calling an exported
Wasm function per pixel, audio sample, or vertex incurs overhead that negates
Wasm performance gains.

Instead, design C/C++ entry points to process entire buffers or memory regions
in one call and read or write contiguous buffer in linear memory:

```js
import initRenderer from './renderer.js';

const wasm = await initRenderer();
const byteLength = width * height * 4;
const ptr = wasm._malloc(byteLength);

try {
  wasm._render_frame(ptr, width, height, samples);
  const pixels = new Uint8ClampedArray(
    wasm.HEAPU8.buffer,
    ptr,
    byteLength,
  ).slice();
  self.postMessage({ pixels, width, height }, [pixels.buffer]);
} finally {
  wasm._free(ptr);
}
```

Note: Accessing `wasm.HEAPU8.buffer` directly after calls that may grow memory
requires reading `wasm.HEAPU8` fresh after Wasm call returns, because
`-sALLOW_MEMORY_GROWTH` detaches previous `ArrayBuffer` when resizing.

## 3. Avoid Blocking the Main Thread

Browser uses cooperative multitasking on the main UI thread. Any WebAssembly
call over a few milliseconds (such as image rendering, ray tracing, physics
simulation, or heavy parsing) **must not** run synchronously on the main
thread, or it freezes rendering and input.

Use one of these approaches to keep UI responsive:

1. **Run WebAssembly module in Web Worker**: Instantiate and call the ES6 Wasm
   module in a module Worker
   (`new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })`),
   and pass rendered buffers via `postMessage` with transferable `ArrayBuffer`s.
2. **Use multithreading (`-pthread`)**: Offload compute to background workers
   with POSIX threads. `-pthread` requires `SharedArrayBuffer`, which needs a
   cross-origin isolated page (`Cross-Origin-Opener-Policy: same-origin` and
   `Cross-Origin-Embedder-Policy: require-corp`).
3. **Yield to browser event loop**: Run continuous C/C++ loops one frame at a
   time via `emscripten_set_main_loop`, or use JavaScript Promise Integration
   (`-sJSPI`) / Asyncify (`-sASYNCIFY`) to pause synchronous C/C++ for async JS.

## 4. Test Runtime Execution and Memory Limits

Always run and verify the compiled WebAssembly module in a real browser, with
no console warnings or unhandled errors:

- **Validate with `-sASSERTIONS` during development**: Build and test with
  `-sASSERTIONS` to catch invalid memory access, missing exports, or ABI
  mismatches early; remove `-sASSERTIONS` for release.
- **Watch for stack overflows in recursive C/C++ code**: Default
  `-sSTACK_SIZE` is 64 KB, much smaller than native OS stacks. Deep recursion
  (e.g. recursive ray tracers or tree traversals) can overflow and corrupt
  linear memory unless converted to a loop or linked with a larger stack
  (e.g. `-sSTACK_SIZE=1MB`).

## 5. Avoid Dynamic Linking if Possible

Emscripten works best with static linking and static archives (`.a`). Shared
libraries (`.so`, `.dylib`, `.dll`) and dynamic linking (`-sMAIN_MODULE` /
`-sSIDE_MODULE`) add code-size and runtime overhead. Avoid them unless runtime
plugin loading is required.

## 6. Porting Existing C/C++ Libraries and Build Integration

When integrating C/C++ into a web app, wire `emcc` / `em++` into the build
pipeline (such as `"build"` in `package.json`) so WebAssembly artifacts compile
before bundling.

When building third-party C/C++ libraries with existing build systems:

### CMake Projects

Wrap `cmake` and `make` with `emcmake` and `emmake`:

```bash
mkdir -p build && cd build
emcmake cmake .. -DCMAKE_BUILD_TYPE=Release
emmake make
```

### Autoconf / Make Projects

Use `emconfigure` to configure cross-compilation toolchain targets and disable
shared libraries:

```bash
emconfigure ./configure --host=wasm32-unknown-emscripten --disable-shared
emmake make
```
