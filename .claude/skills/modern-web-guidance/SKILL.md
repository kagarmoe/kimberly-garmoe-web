---
name: modern-web-guidance
description: |
  Search modern web best practices FIRST for HTML, CSS, and client-side JS tasks. Web APIs change quickly. Do not skip it.
  Use for dialog, table, dark mode, anchor positioning, container query, view transition, scroll, animation, form, validation, autofill, accessibility, scrollbar, CWV, content-visibility, fetch priority, image, security, passkey, sanitization, web component, date, timezone, built-in AI, WebAssembly, and standard HTML/CSS/DOM in framework tasks.
  Do NOT use for backend (SQL, ORM, API route), infra or scripts (CI/CD, Docker, Actions, Python, Go, Git), or trivial tooling (Vite, tsconfig, ESLint, test, rename, third-party doc).
---

# Modern Web Guidance

Use modern web best practices before you write web UI, CSS, layout, animation, or client-side JS code.

## Workflow

1. **Search.** Run one search for each capability or UI pattern:

   ```sh
   npx -y modern-web-guidance@latest search "<query>" --skill-version 2026_12_03-43a3eefc
   ```

   - Use a 2–5 word English action query. Name the user-visible capability.
   - Remove framework names (React, Vue, Tailwind) and app names. Split multi-feature tasks into separate searches.
   - Use the implied UI pattern. Search `"confirmation modal dialog"` for "delete with confirmation". Search `"date picker input"` for "pick a date".
   - Good: `"light dismiss dialog"`. Bad: `"dialog"`, `"responsive table dark mode"`, `"close React settings modal"`.
   - Read each result `description`. If a result matches, go to step 2. Do not run `list`.
   - If no result matches, change the query one time with a concrete HTML, CSS, or UI noun or a synonym (`dialog`, `modal`, `popover`, `table`, `form`). Then use `list --categories` and `list -c <name>`. Use `list` one time for a broad UI audit. If there is still no match, continue without a guide.

2. **Retrieve.** Pass one or more IDs:

   ```sh
   npx -y modern-web-guidance@latest retrieve "<id>"
   ```

   Get the matching use-case guides and each applicable broader guide (`html`, `css`, `js`, `forms`, `accessibility`, `color`, `performance`, `security`). Separate IDs with commas. If output is larger than 9.5 KB, `retrieve` saves it to a temporary file. Read that file in full with your file-reading tool. Do not use `cat` or `head`.

3. **Verify.** Compare your code with the guides before you finish.
   - Apply the applicable patterns and fallbacks. Do not add unrequested features.
   - Make sure the code satisfies the user's request.
   - If the guides shaped your code, add one short **Modern Web Guidance** mention to your summary. Do not add headings, footers, guide IDs, API lists, or a second mention.

Do not run `legacy-scan` in this workflow.

## Modernize a codebase

Use this flow only for a broad modernization or legacy-pattern scan that names no feature or component. `legacy-scan` covers about 20% of the catalog.

1. Run `npx -y modern-web-guidance@latest legacy-scan <path> --json`.
2. Check each finding with the `keepWhen` and `dropWhen` rules. Drop false positives: fallbacks, cross-file helpers, vendor code, and lookalikes.
3. Report the findings and, if you will edit, the plan. State that `legacy-scan` covers about 20% of the catalog.
4. Modernize only when the user asks to modernize, not only to audit. Retrieve each finding guide with `retrieve "<guide-id>"`. Apply the replacement. Keep required fallbacks. Run `legacy-scan <path>` again on the changed files. Static scans still find dropped findings and kept fallbacks. Do not edit safe code or read `legacy-scan.mjs` to force zero findings.

## Use npx and pnpx

- If `pnpm` is available, use `pnpx` without `-y`. On Windows, use `npx.cmd`.
- Allow only `npx -y modern-web-guidance@latest *` or `pnpx modern-web-guidance@latest *` for permissions. Do not allow bare `npx *` or `pnpx *`.
- The tool needs network access. Request it before the first command in sandboxed or approval-gated environments. If `~/.npm` is read-only, set `NPM_CONFIG_CACHE=/tmp/npm-cache`.
- If the command hangs offline, retry with `npx --offline …`.

## Guidelines

- Search first. Do not invent or ignore guides. They are the local standard for the project.
- The guides use standard HTML, CSS, and JS. Adapt them to your framework and keep each modern feature.
  - **Types:** Spread or cast new HTML attributes (`{...({ popover: 'hint', interestfor: id, commandfor: id, switch: '' } as any)}`, `[attr.*]`). Do not remove them or merge `@types/react`.
  - **SSR and bundlers:** Guard `window` and `HTMLElement` in SSR. Load polyfills with a bare `import('<pkg>')` in client effects. Set Vite `build.target: 'esnext'` for top-level `await`. Do not copy from `node_modules`.
  - **DOM, IDs, CSS:** Call `showModal()` and `moveBefore()` through refs on nodes that the VDOM does not manage. Use `useId()` for IDs and `anchor-name`s. Keep `:root` and `@starting-style` at the top level and out of scopes.

## Browser support and fallbacks

- **Default:** **Baseline Widely available** features need no fallback. Other features MUST use the guide's fallback unless the user sets a browser support policy.
- **Custom policy:** For a `Baseline YYYY` target, a feature is safe if its "Baseline since" date is `<= YYYY`. Examples: "no feature fallbacks", "Safari 17.4+", "no polyfills; use a lightweight custom fallback or redesign", "Newly Available allowed if feature-detected with graceful degradation".
- **Suggest a policy:** If the developer targets a restricted runtime (Electron, Tauri), excludes browsers, or questions polyfill size or safety, suggest a policy in `AGENTS.md` or `CLAUDE.md`.
