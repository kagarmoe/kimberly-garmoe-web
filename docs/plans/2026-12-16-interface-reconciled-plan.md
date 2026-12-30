# Interface fixes from reconciled better-interfaces and modern-web reviews (no retheme)

Outcome specification, version 2. Agreed by Claude (claude@agents.invalid) on 2026-12-16.

Changed from version 1: Add the modern-web-practices overnight review: B12-B15 in, analytics strategy held as D5, CSP enforcement split out

## Problem

Two overnight reviews of kimberly-garmoe-web were reconciled: the full better-interfaces skill set (Claude, 2026-12-15) and modern-web-guidance (scan of main 0a8e649 on 2026-12-16: 0 findings across 19 files, 38 guides, 52 rules; the earlier web-1..web-5 items already landed in PR #87). The modern-web side adds nothing open, so the build is the better-interfaces findings that survive the no-retheme rule. Confirmed by rendering: on / between 768px and 1320px the hero is 1183px (md) or 1337px (lg) wide because min-height transfers through aspect-ratio 18/7, so the page scrolls sideways up to 415px and the h1 name and tagline are cut off (iPad landscape, small laptops). Below 768px the hero h1 and label sit over the unscrimmed top of the banner photo: sampled contrast median 2.92:1 for the h1 (needs 3:1) and 25% of the 12px label under 2.55:1 (needs 4.5:1). Unknown URLs render Next's unstyled default 404 on white with no way forward. Mermaid diagrams take two tab stops, name a role-less div, default to fit-to-column so text is about 4px on phones, and still reference the removed Geist font. Smaller drift: project pages show the raw status IN-PROGRESS, the home Projects card hard-codes project names that disagree with its own Featured line, the nav brand wraps at 320px, the plain-CSS a:hover is not gated to hover-capable pointers, and prose inline code shows literal backticks.

## Desired outcome

Every route reads and fits at every width from 320px to 1920px, the first screen on phones meets WCAG contrast, a lost visitor lands on an on-brand 404 with a way back, and diagrams are keyboard-friendly and legible on phones, all without changing the site's theme.

## In scope

- B1 Hero width: stop min-height transferring width through aspect-ratio (components/layout/Hero.tsx:13)
- B2 Mobile hero legibility: darken the overlay behind the h1 and label below md, keeping the desktop composition (components/layout/Hero.tsx:23)
- B3 app/not-found.tsx built from the existing Page and PageHeader, saying the page is missing and linking Home, Writing and Projects
- B4 Mermaid: one tab stop per diagram; the scroller carries role=region and the accessible name (components/blog/Mermaid.tsx:64,77)
- B5 Mermaid: on narrow viewports default to natural size so diagram text stays legible; the toggle keeps working (components/blog/Mermaid.tsx:43)
- B6 Mermaid themeVariables.fontFamily uses the loaded Source Serif 4 variable, not --font-geist (components/blog/Mermaid.tsx:21)
- B7 Project detail eyebrow reuses the statusLabel map (app/projects/[slug]/page.tsx:28, components/projects/ProjectEntry.tsx:4)
- B8 Home Projects card headline derived from content instead of hard-coded names (app/page.tsx:78)
- B9 Nav brand stays on one line at 320px without touching the links (components/navigation/Nav.tsx)
- B10 The plain-CSS a:hover colour moves inside @media (hover: hover) (app/globals.css:61)
- B11 Prose inline code drops the typography plugin's literal backticks (app/globals.css .prose code)
- B12 Mermaid off the critical path: load mermaid and render only when the diagram nears the viewport or after LCP idle; reserve the container height before the <pre> is replaced; keep the <pre> fallback; no new package (components/blog/Mermaid.tsx)
- B13 Security headers in report-only rollout: headers() in next.config.ts with Content-Security-Policy-Report-Only (object-src none, base-uri none, frame-ancestors none), X-Frame-Options DENY, X-Content-Type-Options nosniff, Referrer-Policy strict-origin-when-cross-origin and a conservative Permissions-Policy; HSTS stays with the platform
- B14 Next 16 image API: drop the deprecated priority prop from both hero images; only the measured LCP candidate per viewport gets preload or loading=eager with fetchPriority=high (components/layout/Hero.tsx:14-21,48-55)
- B15 Crawler and share metadata: per-route canonical via alternates, openGraph url and images using the existing banner image, twitter summary_large_image card, app/sitemap.ts and app/robots.ts

## Out of scope

- Any retheme: palette tokens, fonts, type-scale tokens, radii, grid hairlines and chip styling stay as they are
- D1 Nav and page-title naming (Writing vs Essays & Notes, Projects vs Work, Writing vs Writing samples): content and IA decision for Kimberly
- D2 List-entry title size equal to the page h1 (PostEntry, ProjectEntry): type-scale change, held for Kimberly
- D3 Interest vs skill chip styles and grid hairlines crossing the home pipeline text: visual design, held for Kimberly
- D4 External-link arrow on mailto links: copy, held for Kimberly
- Code-review items outside interface scope: unpublished drafts are never filtered (lib/content/index.ts:49,86), project MDX lacks mdxComponents so mermaid will not draw there, local-ai-usage live link is http
- CSP enforcement: flipping report-only to enforced is a follow-up request once report-only violations are reviewed
- D5 Analytics loading strategy (GTM afterInteractive alongside Vercel Analytics): whether both are needed is Kimberly's decision; held
- Build-time Mermaid pre-rendering or any new package

## Constraints

- Do not retheme the site: no change to @theme colour, font or type-scale tokens, no new fonts, no new palette values
- Fix with constraints in the project's own Tailwind 4 idiom and existing tokens; no overflow-x hidden, display none or scaling to hide overflow
- Work in a worktree on a branch and land by PR; main is PR-only; push only to kagarmoe repos
- Nothing is assigned to kagarmoe before 08:00 PST; overnight approvals are Claude's
- npm run lint and npm test pass in CI; every fixed bug gets a regression check that runs in the CI gate where the CI can run one

## Assumptions

- Kimi's modern-web-practices run had not written results to swamp when this was reconciled; the modern-web-guidance scan of main (0 findings) stands in for it, and anything new Kimi reports is added by revising this spec
- Binary calls normally sent to a system-2 agent were made by Claude because no system-2 agent is configured in this repo, oikos, opencode or herdr; each is the in or out line above
- The hero desktop composition at 1440px and wider is the intended look and stays as it renders today
- Revision v2 adds the modern-web-practices overnight review (OVERNIGHT-REVIEW-modern-web-practices.md, 2026-12-16 03:09 PST): findings 1, 3, 4, 5 become B12-B15; finding 2 is already B6; finding 6 is held as D5; CSP enforcement is split out because it cannot be proven safe without preview traffic

## Acceptance criteria

- [ ] **AC1** The viewport-audit sweep of /, /aboutme, /projects, /projects/psara-tube-lab, /blog, /blog/tailnet and /writing-samples at 320-1920px plus 639, 640, 767, 768, 1023 and 1024px reports 0px sideways scroll everywhere
- [ ] **AC2** At 390x844 on /, the sampled 5th-percentile contrast of the hero h1 is at least 3:1 and of the hero label at least 4.5:1
- [ ] **AC3** An unknown URL returns status 404 and renders the site nav, footer and paper background, an h1 saying the page is missing, and links to Home, Writing and Projects
- [ ] **AC4** On /blog/tailnet each diagram is exactly one tab stop, and that element exposes role region with an accessible name
- [ ] **AC5** At 390px on /blog/tailnet a diagram's node text renders at 12px or larger before any toggle, and the toggle switches between natural size and fit to column
- [ ] **AC6** No source file references --font-geist
- [ ] **AC7** /projects/adored shows the eyebrow In progress, matching the /projects list
- [ ] **AC8** The home Projects card names only projects that exist in content/projects and agrees with its Featured line
- [ ] **AC9** At 320px the nav brand renders on one line and does not overlap the About, Writing and Projects links
- [ ] **AC10** Tapping a link on a touch device leaves no latched ochre hover colour: the a:hover rule sits inside @media (hover: hover)
- [ ] **AC11** Inline code in /blog/tailnet renders without literal backtick characters
- [ ] **AC12** git diff against main changes no @theme token value and no font import, and / at 1440x900 renders the same hero composition as before
- [ ] **AC13** npm run lint, npm test and npm run build pass, and the PR's CI is green
- [ ] **AC14** On /blog/tailnet and /blog/swamp-serves no mermaid chunk is requested before the diagram nears the viewport or the post-LCP idle point, no layout-shift entry comes from the diagram container when the SVG replaces the <pre>, and with JavaScript disabled the <pre> still renders
- [ ] **AC15** A preview response for / carries Content-Security-Policy-Report-Only, X-Frame-Options, X-Content-Type-Options, Referrer-Policy and Permissions-Policy
- [ ] **AC16** With the report-only policy, exercising /, /blog/tailnet and /projects (analytics, fonts, images, Mermaid) logs no violation, or each violation is recorded for the enforcement follow-up
- [ ] **AC17** No component passes priority to next/image, the home HTML preloads at most one hero image, and LCP on / at 390x844 and 1440x900 is no worse than before
- [ ] **AC18** Every route has a canonical link to its own URL, /sitemap.xml and /robots.txt return 200 with robots.txt pointing at the sitemap, and og:image, og:url and twitter:card are present

## Kind

General requirements (kind app), not a recipe: it is released when the outcome owner has tried the delivered version and every acceptance criterion passed.

## Reads or writes

It changes things:

- Edits components/layout/Hero.tsx, components/blog/Mermaid.tsx, components/navigation/Nav.tsx, app/page.tsx, app/projects/[slug]/page.tsx and app/globals.css
- Adds app/not-found.tsx and any regression tests
- Changes what visitors see on the home hero below 1320px, on 404s, on diagrams and on project pages; deployed by Vercel when the PR merges
- Edits next.config.ts and app/layout.tsx; adds app/sitemap.ts and app/robots.ts; changes response headers and when Mermaid loads

## Risk and size

low risk, large. The full spec.

## Open questions

None.

## How it is done today

Not described.

## People

- Claude (claude@agents.invalid), outcome owner

---

puddleworks.dev/outcome-spec/v1 · [request bd31f018-6532-4690-9cb6-63c4f817a96f](http://127.0.0.1:3003/requests/bd31f018-6532-4690-9cb6-63c4f817a96f) · spec hash 61ef2055ee5fea5a265b8aa18bec53a78ceff1b37066ce1d3fcd8b0e191adc26
