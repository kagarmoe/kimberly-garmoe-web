# Dark mode toggles

Dark mode toggle lets users override system color scheme for one site.
Update `<meta name="color-scheme">`: `light dark` follows system preference; `light` or `dark` pin explicit scheme.
Colors (`light-dark()`), system colors, and native UI key off CSS `color-scheme`, so toggle keeps that property in sync with `<meta>` (see [Reflect the override in CSS](#reflect-the-override-in-css)).

## Persistent toggle, settings control, or no toggle at all?

Most sites do not need persistent toggle in site UI (header, nav, footer).
Follow system preference by default. If manual override is needed, put control in separate settings surface: settings page, panel, or overlay.

Pinning scheme against OS is legitimate but rare. Keep rare intents behind progressive disclosure, not always-visible control.

Do NOT add one just because developer sites commonly do: developer interest does not represent typical users.

## Implementation

First, follow `dark-mode` (via `npx -y modern-web-guidance@latest retrieve "dark-mode"`) for both schemes, defaulting to system preference.

### Data model

Toggle data model typically has three states:
1. System (no stored value): follows system scheme. Ideally default.
2. Light (stored as `"light"`): light theme regardless of system scheme.
3. Dark (stored as `"dark"`): dark theme regardless of system scheme.

Store state in `localStorage` and reflect it in `<meta name="color-scheme">` in document head.

### Reflect the override in CSS

`<meta>` is only *presentational hint*: author CSS `color-scheme` overrides it.
Because `dark-mode` (via `npx -y modern-web-guidance@latest retrieve "dark-mode"`) sets `color-scheme: light dark` on `:root`, updating `<meta>` alone is no-op; CSS wins.
Map `<meta>` back to property:

```css
:root {
  color-scheme: light dark;

  &:has(> head > meta[name="color-scheme"][content="dark"]) {
    color-scheme: dark;
  }
  &:has(> head > meta[name="color-scheme"][content="light"]) {
    color-scheme: light;
  }
}
```

DO NOT hardcode `color-scheme: light` or `color-scheme: dark` as root default; base declaration MUST stay `light dark`.
CSS MUST NOT depend on JS: if JS never runs, `<meta>` stays `light dark` and site follows system preference.

### Persistence and FOUC prevention

Persist override in `localStorage`; remove it when returning to system default.

To avoid wrong-scheme flash, apply stored value in inline script (NOT `type=module`, NOT `defer`) immediately after `<meta>`:

```html
<meta name="color-scheme" content="light dark">
<script>
document.querySelector('meta[name="color-scheme"]').content = localStorage.getItem("color-scheme") ?? "light dark";
</script>
```

- This inline script exists only for FOUC prevention. Keep it minimal; additional toggle JS can load later.
- Rarely, `localStorage` throws (e.g. site data blocked). Since this script does nothing else, only side effect is console error. Wrap in `try .. catch` if needed. Ensure theme still applies even if not persisted.
- Another tab can change override: handle `window`'s `storage` event to stay in sync.
- DO NOT use `matchMedia()` to remove stored value when system preference changes to match it.
Many OSes switch schemes automatically by time of day; removing stored value whenever two coincide would make pinning scheme impossible.

### Branching for HTML and non-color values

Colors need no extra work: once `<meta>` maps to `color-scheme`, `light-dark()` follows it.
This section covers other values (e.g. `font-weight`, media sources).

When page follows system preference, `(prefers-color-scheme: dark)` branches correctly, including `<picture>` or `<video>` sources.
Overriding scheme complicates this: system preference is no longer source of truth, and APIs accepting only media queries have no direct alternative.

Do NOT rely exclusively on JS-applied classes like `.dark`; they are wrong if JS does not load and OS default is dark.

Combine media query with `:root:has(> head > meta[name="color-scheme"][content="dark"])` (or `light`) to branch.
See `selector-atrule-combinations` (via `npx -y modern-web-guidance@latest retrieve "selector-atrule-combinations"`) for elegant implementation.

Control options are non-color branches too: include both states in markup (icon plus visually hidden action text, e.g. "Switch to dark theme") and hide inactive one with these selectors.
`display: none` also removes redundant option from AT, so control needs no JS when system preference changes.

For in-HTML media, include both versions as separate elements and toggle visibility.
Hiding `<source>` elements with `display: none` does not work.

## User Interface

### Two or three states?

In all cases, UI MUST support reverting or setting color scheme to system.

Prefer two states in space-constrained toggles (e.g. persistent site chrome header, nav, footer) where space is limited and settings tweaks are orthogonal to user goal.

Control in separate settings surface (page, panel, overlay) MAY expose all three states ("Light", "Dark", "System"): users make deliberate decisions about future behavior, and there is room to explain.

Three explicit states are also warranted for context-aware schemes (e.g. dimmer light mode when OS is dark), since "Light" and "System (currently light)" genuinely differ.

### Two-state toggles

Such control tends to be temporary comfort adjustment ("it's too bright now"), not long-term state preservation.
So two-state toggles need only two of three settings: system (to revert) and current opposite of system, stored as its literal value.

Only two states should be:

1. System default — no stored value, `<meta>` content `light dark`. Displayed as current resolved value (e.g. sun icon when light).
2. Override — stored literally as `light` or `dark`.

When user toggles:

1. Target scheme = opposite of currently *rendered* scheme (stored value if any, else system preference). Intent is "select opposite of what I see", NOT "inverse of system default".
2. If target differs from current system preference, store it literally.
3. If target matches current system preference, user is undoing adjustment: remove stored value. DO NOT store it; that would invisibly pin scheme against future system changes.
4. Set `<meta>` to stored value, or `light dark` if none.

IMPORTANT: Check divergence only at storage time, never retroactively: keep stored value that system preference later changes to match.

Example, starting with OS light:

1. User toggles. Dark differs from system, so `dark` is stored; site turns dark.
2. OS changes to dark. Site stays dark (stored value matches system, but is kept).
3. OS changes back to light. Site stays dark.
4. User toggles. Target (light) matches system, so stored value is removed and site follows system.

### Three-state toggles

With more space and users already setting long-term preferences, tri-state control adds clarity.
Data model maps to three UI options: system, light, dark.

To reduce cognitive load, "system" option should show current system setting, for example:
- Icon, e.g. sun icon at bottom right of system icon
- Text, e.g. "System (Currently light)"
