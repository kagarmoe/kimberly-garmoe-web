# Lazy load video and audio

Media elements (`<video>`, `<audio>`) and resources (`<video poster>` images, preloaded metadata) consume significant network/storage bandwidth on initial load. Even with `preload="metadata"` or `preload="none"` on `<video>`, the browser eagerly fetches `poster` immediately. `preload="metadata"` also starts range requests for media headers on every player.

Adding `loading="lazy"` to offscreen `<video>`/`<audio>` defers all media network requests, including `poster` downloads, `preload` hints, and `autoplay`. Requests wait until the element reaches a browser-calculated distance from the visual viewport.

## How to implement

1. **Add `loading="lazy"` to offscreen media**: Apply `loading="lazy"` to below-the-fold `<video>`/`<audio>`. Omit `loading` above the fold so it defaults to `eager`.
2. **Set explicit `width` and `height` on `<video>` elements**: Specify integer `width`/`height` (CSS pixels) on `<video>`. Unloaded videos default to `300`×`150`; without sizing, a lazy video may miss the visible viewport and never load, or cause disruptive layout shifts (CLS).
3. **Include the `controls` attribute on `<audio>` elements**: Always include `controls` on `<audio loading="lazy">`. Without them, `<audio>` has no intrinsic visual box, cannot intersect the viewport, and never loads or autoplays.
4. **Coordinate `preload` and `poster` attributes**:
   - On `<video loading="lazy">`, `poster` fetch and `preload` behavior (`none`, `metadata`, `auto`) wait until near the viewport.
   - Pair `loading="lazy"` with `preload="none"` when the user must press play after scrolling; use `preload="metadata"` when duration/first-frame data should populate on viewport entry.
5. **Handle lazy `autoplay` safely**: With `loading="lazy"` plus `autoplay` on muted `<video>` (or opt-in `<audio controls>`), playback/download wait until near the viewport. Always respect `@media (prefers-reduced-motion: reduce)` before autoplaying motion media.

If media autoplays audio longer than 3 seconds, provide pause, stop, or independent volume control (WCAG 1.4.2 Audio Control).

## Example code

```html
<!-- Above-the-fold hero video: DO NOT use loading="lazy".
     Omit loading (defaults to "eager") so the poster and initial media load immediately. -->
<video
  controls
  width="1280"
  height="720"
  poster="/images/hero-poster.jpg"
  preload="metadata"
>
  <source src="/media/keynote.webm" type="video/webm">
  <source src="/media/keynote.mp4" type="video/mp4">
  <track src="/media/keynote-en.vtt" kind="captions" srclang="en" label="English">
</video>

<!-- Below-the-fold video player:
     MANDATORY: Specify integer width and height attributes so the unloaded video
     has a non-zero layout box to intersect the viewport and avoids layout shift.
     Both the poster image and preload="metadata" are deferred until near the viewport. -->
<video
  controls
  loading="lazy"
  width="800"
  height="450"
  poster="/images/tutorial-poster.jpg"
  preload="metadata"
>
  <source src="/media/tutorial.webm" type="video/webm">
  <source src="/media/tutorial.mp4" type="video/mp4">
  <track src="/media/tutorial-en.vtt" kind="captions" srclang="en" label="English">
</video>

<!-- Below-the-fold inline product loop:
     With loading="lazy" and autoplay, downloading and playback wait until the
     video approaches the viewport. Include muted and playsinline for autoplay. -->
<video
  controls
  loading="lazy"
  autoplay
  loop
  muted
  playsinline
  width="640"
  height="360"
  poster="/images/feature-loop-poster.jpg"
>
  <source src="/media/feature-loop.webm" type="video/webm">
  <source src="/media/feature-loop.mp4" type="video/mp4">
  <track src="/media/feature-loop-en.vtt" kind="captions" srclang="en" label="English">
</video>

<!-- Below-the-fold audio player:
     MANDATORY: Include the controls attribute. Lazy-loaded <audio> without
     controls is invisible, cannot intersect the viewport, and will never load. -->
<figure>
  <figcaption id="episode-title">Episode 42: Browser Architecture Deep Dive</figcaption>
  <audio
    controls
    loading="lazy"
    preload="metadata"
    src="/media/episode-42.mp3"
    aria-labelledby="episode-title"
    aria-details="episode-transcript"
  ></audio>
  <details id="episode-transcript">
    <summary>View transcript</summary>
    <p>Transcript content for Episode 42...</p>
  </details>
</figure>
```

```javascript
// Pause autoplaying videos when the user prefers reduced motion
const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

function syncReducedMotion(prefersReducedMotion) {
  for (const video of document.querySelectorAll('video[autoplay]')) {
    if (prefersReducedMotion) {
      video.removeAttribute('autoplay');
      video.pause();
    }
  }
}

syncReducedMotion(reducedMotionQuery.matches);
reducedMotionQuery.addEventListener('change', (event) => {
  syncReducedMotion(event.matches);
});
```

## Best practices

- **MANDATORY**: Always set explicit `width`/`height` on `<video>`. Unloaded videos have `300`×`150` intrinsic size and never load unless they intersect a visible page part.
- **MANDATORY**: Always include `controls` on `<audio loading="lazy">`. Without `controls`, lazy `<audio>` is not visibly rendered and never loads or autoplays.
- **DO NOT** apply `loading="lazy"` to above-the-fold or Largest Contentful Paint (LCP) `<video>`; it delays both `poster` and video fetch.
- **DO** omit `loading` for default eager loading instead of writing `loading="eager"`.
- **DO NOT** rely on the `window` `load` event for lazy `<video>`/`<audio>`; it fires only for eager media, even if a `loading="lazy"` element starts in the visual viewport.
- **DO** note that browsers defer `loading="lazy"` media only with JavaScript enabled (anti-tracking: stops servers inferring scroll via media requests when scripting is off).

## Fallback strategy

Support for Lazy-loading media: Limited availability.
Supported: Chrome 150 (Jun 2026), Edge 150 (Jul 2026).
Unsupported: Firefox, Safari.

If your Baseline target lacks `loading="lazy"` on `<video>`/`<audio>`, choose progressive enhancement or an `IntersectionObserver` fallback by bandwidth needs:

### Progressive enhancement (recommended default)

Browsers not recognizing `loading="lazy"` ignore it and use standard `preload` loading. Pairing with `preload="none"` or `preload="metadata"` avoids upfront full-file download, but `<video poster>` and `preload="metadata"` headers still fetch eagerly.

### Custom code fallback (`IntersectionObserver`)

To strictly defer `<video poster>` downloads, `preload="metadata"` requests, or viewport playback without native support, feature-detect `Object.hasOwn(HTMLMediaElement.prototype, 'loading')`, then use `IntersectionObserver`:

```javascript
// Feature-detect native media lazy loading on HTMLMediaElement.prototype
const supportsLazyMedia = Object.hasOwn(HTMLMediaElement.prototype, 'loading');

if (!supportsLazyMedia) {
  const lazyMediaElements = document.querySelectorAll(
    'video[loading="lazy"], audio[loading="lazy"][controls]',
  );

  // Example-only rootMargin value; adjust distance threshold for your layout
  const mediaObserver = new IntersectionObserver(
    (entries, observer) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;

        const media = entry.target;

        // Restore deferred poster and preload attributes when entering the viewport
        if (media.dataset.poster) {
          media.poster = media.dataset.poster;
          delete media.dataset.poster;
        }

        if (media.dataset.preload) {
          media.preload = media.dataset.preload;
          delete media.dataset.preload;
        }

        if (media.dataset.src) {
          media.src = media.dataset.src;
          delete media.dataset.src;
        }

        for (const source of media.querySelectorAll('source[data-src]')) {
          source.src = source.dataset.src;
          delete source.dataset.src;
        }

        media.load();
        observer.unobserve(media);
      }
    },
    { rootMargin: '200px 0px' },
  );

  for (const media of lazyMediaElements) {
    // Hold back network fetches in unsupported browsers until intersection
    if (media.hasAttribute('poster')) {
      media.dataset.poster = media.getAttribute('poster');
      media.removeAttribute('poster');
    }
    if (media.hasAttribute('preload') && media.getAttribute('preload') !== 'none') {
      media.dataset.preload = media.getAttribute('preload');
    }
    media.preload = 'none';
    mediaObserver.observe(media);
  }
}
```
