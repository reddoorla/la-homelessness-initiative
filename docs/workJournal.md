# LA Homelessness Initiative — Work Journal

Running log of build work: what was done, why, and where it landed.
Chronological — newest entry at the bottom.

The convention is in [CLAUDE.md](../CLAUDE.md) under "The work journal". In
short: every working session appends a dated entry, prose over bullets, why
over what, and history is never edited to be right — a later entry corrects an
earlier one and says so.

---

## 2026-09-05 — Journal opened, and 89 commits of history summarised rather than reconstructed (`chore/work-journal`)

The journal starts today, so this first entry is a **backfill**: a coarse
summary written from the commit log, not from memory. Detail below this line is
trustworthy; detail above it is not, and nothing here should be cited as though
someone wrote it down at the time. For anything before 2026-09-05 the commit log
is the record.

**What this repo is.** A bespoke single-page SvelteKit site — `<title>Hearts and
Minds` — making the case on homelessness in Los Angeles County: six full-screen
frames the visitor advances through, an emergency-help modal, a "myths" panel
whose claims shatter on click, animated statistics, and a wall of partner
organisations. There is no CMS. Every word is hard-coded in
`src/routes/+page.svelte`, all 2,613 lines of it; `$lib/stores/activeFrame` holds
which frame is showing and `Panel.svelte` translates the rest off-screen.

**The eras.** 89 commits, one author, in two very different modes. **67 land in
ten weeks of 2024** (20 in May, 38 in June, 9 in July) — the original hand-built
animation work, with commit messages to match: "shattering first pass", "moved
the bench up", "moving svgs up on mobiel for toolbar", "bob". Then the site sits
still: **one commit in all of 2025**, adding `robots.txt`. It returns in
**2026-06** (14) and **2026-07** (7), and that burst is fleet adoption rather
than feature work — the Svelte 5 stack (#1), the org's reusable CI workflow and
renovate preset (#3), Node 24 and pnpm 11 (#5), Typekit folded into the shared
kit `noj4tji` and loaded async (#6, #7), the contact form moved off reCAPTCHA +
SendGrid onto central ingest (#8), a11y labelling (#9), then `/health` (#15) and
a smoke suite (#16). One content change hides in there: `ed67a26` re-framed the
copy from youth mental health to county-wide.

**The naming has never agreed with itself.** Repo `la-homelessness-initiative`,
Netlify site `la-homelessness-general`, page title "Hearts and Minds",
`.env.example` forms slug `youth-mental-health` — all one site. Nothing breaks;
it just costs a few minutes every time someone hunts for the deploy.

**State as of this entry.** `main` at `5c59adc` (2026-08-02), unmoved since, no
open PRs. The checkout was parked on `ci/wire-smoke-tests` at `20e8f83` —
squash-merged as #21 on 2026-07-16 and nine commits behind `main` — clean tree,
nothing in flight, so this branch was cut from `origin/main` instead: a PR off
that stale base would have proposed reverting nine merged commits, the
security-advisory clearance in #25 among them. Half a dozen abandoned
`renovate/*` branches remain on the remote with no PRs attached.

**What changed today.** `CLAUDE.md` and this file, nothing else.

## 2026-10-06 — Search Console verification tag on the live domain

The operator asked to add Search Console to "lahomelessness" and gave the HTML-tag verification token. Two repos match the name. The tag goes here because this repo is the one with a custom domain: its Netlify site owns `www.lahomelessnessawareness.org`, and la-homelessness-youth is marked `no custom domain`, so a Search Console property can only verify on this one. The `<meta name="google-site-verification">` sits in `src/app.html`, beside the other static head tags, rather than in the page's `<svelte:head>`. That way it ships on every route, including the error page, and does not depend on hydration. A smoke test asserts the tag and its exact token on `/`. It fails with the tag removed and passes with it in place. Google's own Verify button is the real check, and it can only pass after this deploys.

## 2026-10-19 — SvelteKit 3 and adapter-netlify 7 on `createKitConfig` (branch `claude/p1-53-kit3`, replaces #51 and #52)

Renovate opened kit 3 (#51) and adapter-netlify 7 (#52) as two separate PRs, and neither can land alone: adapter 7 peers kit ^3, and kit 3 refuses to start beside a `svelte.config.js` (`config_file_unsupported`). This is the factory-shaped port (reddoor-maintenance P1-53), done the way la-homelessness-youth#32 did it, since that repo was split from this one in July and the two still share their routes almost line for line. `@reddoorla/maintenance` went from ^0.97.0 to ^0.109.0 (installed 0.109.0, peer range `^2.0.0 || ^3.0.0`), whose `createKitConfig` takes kit 3's top-level options and adds the `$lib` aliases kit 3 no longer provides. Kit resolved to 3.1.0, the adapter to 7.0.1. The bump broke nothing else here: the eslint, playwright and forms exports this site uses are unchanged.

Kit 3 exposes only the environment variables a `src/env.ts` declares. Before this change the forms endpoint and `/health` read `FORMS_INGEST_URL`, `FORMS_INGEST_TOKEN` and `PUBLIC_TURNSTILE_SITE_KEY` through `$env/dynamic/*`; on kit 3 without a declaration those are `undefined` with only a build warning, so the contact form would have stopped delivering while every check stayed green. All three are now declared (the token and URL private, the sitekey public) and read through `$app/env`. A preview of the build with all three set answered `/health` with `{"ok":true,"prismic":"skipped","forms":{"ingestUrl":true,"ingestToken":true,"turnstile":true}}`. The `/dev` layout's `dev` flag moved from `$app/environment` to `$app/env`. No `prerender.origin` was ever set here and every route is `prerender = false`, so nothing bakes an origin: a build with `URL` set leaves zero files under `build/` containing `sveltekit-prerender`, before and after.

The starter's kit-config gate is `tests/kit-config.spec.ts`, a Playwright spec rather than the starter's vitest file, because `pnpm test` here is the smoke suite and is what CI runs. It opens no page. Of its four mutations, three turned the spec red on its own assertion (a `$app/stores` import in `Panel.svelte`, `paths.origin` set, `FORMS_INGEST_TOKEN` undeclared). The fourth, a restored `svelte.config.js`, went red one step earlier: Playwright's web server is a vite dev server, which refused to start on `config_file_unsupported`, so the spec's own existence check never ran. It is still a red `pnpm test`, and `pnpm build` fails the same way.

One belief corrected: the `config.alias` deprecation that kit 3.1.0 now prints on every sync, build and test run is expected, not a defect of the port. `createKitConfig` sets `alias` on purpose, because kit 3 dropped `$lib`; moving to subpath imports is a later change. svelte-check reports 0 errors and 0 warnings, as it did on staging.

## 2026-10-20 — The suggestion form is covered by the fleet's form-e2e probe (`claude/od31-form-e2e-testmode`, into `staging`)

The nightly form-e2e probe in reddoor-maintenance refuses to submit to a site whose `/health` does not declare `forms.testMode`, because an unmarked probe is a real lead. It also needs a `<form>` in the DOM at `domcontentloaded` on `/contact` or `/`. Here the form was the suggestion modal, behind `{#if isSuggestionModalActive}`, absent from the DOM until a click, and `/contact` 404'd. Operator decision 31 (reddoor-maintenance#779) put this site and four others in one PR each, this one into a `staging` recut from `main`.

The modal now stays in the DOM while closed, invisible and `inert`, with a CSS transition (400 ms, translate and opacity from the left) standing in for the `fly` that only ran on an `{#if}` mount. `/contact` 301s to `/?<query>#contact`; the homepage opens the modal for that hash, then drops it so a reload stays closed. The client built its JSON from bound state, which the probe's injected hidden input is not part of, so it reads `testMode` from the form element; `/api/forms` forwards it as top-level `testMode: true` and `/health` declares it. "THANK YOU!" carries `role="status"`, and the layout sets `html[data-hydrated]`.

**Tried and reverted.** An always-present `role="status"` wrapper, so the thanks would be announced reliably, was a flex item of the modal's `gap-20 items-center` column: it added an 80 px gap under the form and centred the thank-you. `role="status"` went back on the thank-you block, and the announcement is #58, which also records why an `sr-only` sibling would be worse (Playwright counts a 1 px box as visible, so the probe would pass before any submission). The form's id was `contact`, so `/#contact` scrolled the opened modal 48 px; it is `contact-form` now.

**The probe cannot see a broken forward.** Against a local fixture that declares `testMode` and drops it, maintenance's real runner reported success. So the smoke suite starts a capture ingest (`tests/smoke/ingest-capture.ts`, a free port per run), `playwright.config.ts` forces `FORMS_INGEST_URL` at it, and `tests/smoke/contact-form-e2e.spec.ts` submits the real form and asserts on the body ingest would receive. Each brief mutation turns it red: the server dropping `testMode` (1 of 5), reading it from bound state (1 of 5), no `role="status"` (2 of 5), a broken hash opener (3 of 5). Against this branch's production build, with ingest pointed at a local capture server, the real runner followed the 301, opened the modal, and the captured body carried `testMode: true`.

## 2026-10-21 — `main-gate` waits for the activity feed to reach the PR head (`claude/main-gate-activity-retry`, into `staging`)

`main-gate` proves that only `reddoor-renovate[bot]` pushed to a fast-track branch by reading the repository activity feed, and that feed is eventually consistent. On 2026-10-21 it listed nothing 22–24 seconds after Renovate created the branch for reddoorla/la-homelessness-initiative#65, a vite security patch, so the gate failed closed and the PR sat red until it was re-run by hand. The file here is now reddoor-maintenance's template from reddoorla/reddoor-maintenance#1625, byte for byte. It trusts the feed only once the newest entry is the PR's head commit and the feed lists a `branch_creation`, reading again for up to 60 seconds before it fails closed. Retrying merely until the feed was non-empty was the first draft, and review rejected it: a partly filled feed could show Renovate's creation without a stranger's later push. The stranger-pusher check is unchanged. `pull_request_target` runs `main`'s copy, so this takes effect at the next promotion. The test, the mutations and the live dry run are in reddoor-maintenance's `docs/journal/2026-10-21-1440-main-gate-activity-retry.md`.

## 2026-11-03 — GA4 starts on the production host, behind a /privacy page that names Reddoor (#74, `db18608`; `claude/lahi-privacy-values`, into `staging`)

LAHI was the one maintained site still broken at one end of reddoor-maintenance#921. Its fleet row has held GA4 property `500039567` since 2025-08, and that property's only web stream is `G-G426EJ3SDP` on www.lahomelessnessawareness.org, but nothing had ever fed it: the Data API read **0** active users over 28 days, and the live site loaded no gtag loader and sent no collect beacon in Chromium with scroll, click and keypress, while Roalson (`G-J59YY1H8FB`), the control, did both under the same probe.

#74 adds `src/hooks.client.ts`, the maintenance `analytics-tag` recipe's own template gated on www.lahomelessnessawareness.org. The recipe refuses kit 3 sites, so the file was written by hand, with one change to the template: kit 3 exports `ClientInit` from `@sveltejs/kit/hooks`, and the template's `@sveltejs/kit` import fails `svelte-check`. The recipe also refused because the site had no `/privacy` page, which GA4's terms require (site-launch runbook step 7). So #74 ports the starter's page and `policy.ts`, linked under the last frame's logo because this site has no footer. Its services list is declared, not derived: the starter's derivation reads the six partner organisations' YouTube **channel links** as embeds and would have claimed the site shows YouTube video. On the dev server served under the production hostname, the tag loaded and beaconed `G-G426EJ3SDP`; on localhost it stayed inert; with the hook removed, nothing loaded.

#74 left the policy's owner, contact email and effective date empty, so the page read "[client legal name]" and "[privacy contact email]", as roalson.com/privacy has since 10-28. The client had given none of them, and nothing on the site names an owning organisation or an email. The operator's answer on 11-03, asked twice: "if there's no value default to reddoor". This branch fills them with **Reddoor Creative**, **info@reddoorla.com** and **2026-11-03**, so the page now reads `Reddoor Creative ("we") runs this website` and `Effective November 3, 2026`. The decision is `decisions/2026-11-03-2021-921-lahi-privacy-values.md` in reddoor-workspace.

Still open, and worth knowing before anyone edits the policy. The page stays a draft (`PRIVACY_POLICY_DRAFT = true`), so it is noindexed and shows the draft banner. The starter's line "This site is not meant for children under 13" stays as written, though LAHI's partners include youth and student organisations; that is the client's call. If the client later names its own legal entity and contact, those three values in `src/routes/privacy/+page.server.ts` are the only change. The review minors #74 did not fold in are #75.

## 2026-11-04 — /privacy gets a main landmark and a meta description (#82, `fix/p1-97-privacy-main`, into `staging`)

The fleet-lighthouse browser check (run 41784651450) marked the site Broken a day after #77 shipped `/privacy`, though the page rendered fine: 200, `<h1>Privacy Policy`. It failed two of the check's rules, both read from reddoor-maintenance `src/audits/browser.ts` rather than from the report: `page.locator("main, [role=main]").first().isVisible()` ("no visible <main>", desktop on all three engines and mobile), and a non-empty `meta[name="description"]` parsed from the served HTML (the `title/meta` entry). The home page passes both only because it brings its own `<main>` and description; the layout has neither, so every new route has to bring its own. The ported starter page brought neither. `curl … /privacy | grep -cE '<main|name="description"'` read **0** live at 9:02am PT and **2** on deploy-preview-82 at 9:15am PT.

The article now sits in `<main>`, and the head carries "How Hearts and Minds collects, uses and protects personal information." unconditionally. The draft `robots` meta is unchanged. The smoke marker for `/privacy` went from `article` to `main article`, and every HTML route in the manifest must now serve a non-empty description in its SSR HTML. The test worth knowing about is the new `tests/privacy-render.spec.ts`. `PRIVACY_POLICY_DRAFT` is `true`, so the smoke suite only ever sees the draft render, and a description wrapped in `{#if p.draft}` would pass it and then vanish the day the draft flag is lifted. The spec loads the page through the site's own Vite config (`ssrLoadModule`) and renders it with `svelte/server` with `draft` true and false, without a browser. Four mutations each turned a test red: `<main>` back to `<div>`, the meta removed, the meta gated on draft (only the draft=false render catches it), and an empty `<main></main>` beside the article.

**Defect of my own, caught by the suite.** The `sed` that changed the privacy marker to `main article` matched the home entry's identical `hydrationMarker: "main" },` too, so `/` began failing. Locally I first took it for the cold-start flake that the `/contact` modal test shows here; a control run on clean `staging` passed home, which pointed back at the diff. That `/contact` failure is real but environmental: it fails on a cold Vite start in a cloud container on clean `staging` too, and passes warm and in CI.

Review (one round, Opus) found nothing above minor. It re-ran the check's mobile probe on `/privacy`, and `main` was visible at 412×2668 on a Pixel 7, 390×2860 on an iPhone 14 and 1440×1996 on desktop, with no overflow. Two minors were folded in: the render spec's regex accepted a `main` beside the article rather than around it, and the content regex stopped at the first apostrophe (it read "Raising awareness for LA" off the home page's "LA's"). Code search shows the same `/privacy` template in reddoor-starter and medical-solutions-of-texas. Neither is flagged and neither was touched. The promotion to `main` is the operator's; until then the live site stays flagged.

## 2026-11-05 — `@types/node` back to the runtime's major, 24 (P1-100, `claude/p1-100-types-node-24`)

`.nvmrc` is 24.22.2, but `@types/node` was `^25`, set in the 2026-06-07 onboarding (`4ed4d9b`). Types for a newer Node describe APIs production does not have: code that uses one passes `svelte-check` and then fails at runtime. The operator's rule is that `@types/node` follows the runtime (workspace `decisions/2026-11-04-1736-erp-majors-base-and-node26.md` 2(a)). The nightly deps audit holds `@types/node` only at the runtime major (maintenance P1-98), so at 10:15pm PT 11-04 it recorded `@types/node@25` as this site's one major behind, and the cockpit put the site in Watch. The fix is the pin `^24.19.2`. The lockfile change is only `@types/node` 25.9.9 → 24.19.2, plus the peer-dependency suffixes of the lockfile keys for every package that peers on it (kit, vite and the plugins built on vite, among others).

No Renovate change was needed. Renovate gives `@types/node` node versioning, which counts only majors with an LTS date as stable, so it never offers 25, an odd major with no LTS date. It does offer 26, in the same branch as the runtime, `renovate/staging-node-26.x`. That is not a group rule: Renovate strips `@types/` when it names a branch, so `node` and `@types/node` land on the same branch name while both target 26 (both from a review's reading of Renovate's source; the Dependency Dashboard shows the pair). That PR may open in Monday's window. Node 26 is maintenance P1-99, which the operator holds; nothing in Renovate holds it, so the hold is that no one merges that PR until AWS `nodejs26.x` is GA.

**How I know the site uses no Node 25-only type.** I first tried a probe using `QuotaExceededError` (from the ERP recipe), and it could not tell 24 from 25: that name only arrives in types 26, so it failed on both. `node:quic` is in types 25 and not in 24. A file importing it passes `svelte-check` on 25.9.9 and fails on 24.19.2 with `Cannot find name 'node:quic'` (run on CalTex). So a clean check on 24 is evidence. Here: lint, `svelte-check` (0 errors, 0 warnings), build and `pnpm test` (the smoke suite, 23 of 23) pass on `staging` and on the branch. The site is server-rendered and prerenders nothing, so I compared the whole `.svelte-kit/output` (142 files) instead. The raw diff was 19 files, and two builds of the same branch already differ by 4. After normalising the pnpm store directory names (kit's directory is a hash of its peer set, which includes `@types/node` through vite, and the path is in the bundle's comments and source maps), the build version, `__sveltekit_<id>` and Rolldown's per-build `ROLLDOWN_FILE_URL_*` placeholder, all 142 are identical. Changing one character in a copy fails the diff.

**The audit, run locally through its production path** (`loadHoldRules` + `scanOutdated`): on CalTex's `staging` it lists `behind: ["@types/node@25"]` (the 10:15pm PT nightly recorded the same here); on this branch, `behind` no longer names `@types/node`, and `held` lists `@types/node@24` ("runtime Node 24"). Mutation 2 (CalTex): with `.nvmrc` set to 25 and types 24, the audit lists `@types/node@24` as behind.

## 2026-12-03 — The smoke config passes `--bypass-lock` to vite 8.4+ (reddoorla/reddoor-maintenance#2317)

vite 8.4.0 refuses a second `vite dev` for the same project, whatever the port: "Found another Vite dev process for this project ... Pass --bypass-lock". This site's `playwright.config.ts` replaces the shared base's `webServer` whenever `REDDOOR_SMOKE_PORT` is set. That is the central smoke audit's path, and since reddoorla/reddoor-maintenance#613 also any run on a base new enough to set the port itself. So maintenance's fix (reddoorla/reddoor-maintenance#2315, reddoorla/reddoor-maintenance#2316) never reached it. The config now carries the smoke-suite recipe template's inline `viteHasCommandLock()` and appends ` --bypass-lock` only when the site's own `node_modules/vite` is 8.4 or later. vite 8.3 rejects the flag (`CACError: Unknown option --bypassLock`).

Measured here on vite 8.4.0 with the site's own unflagged `vite dev` running: `reddoor-maint audit --only smoke` (maintenance 0.122.0 from source) failed in 5 s before the change. After it, the suite got past the lock and ran: 22 passed and 1 failed, `tests/smoke/contact-form-e2e.spec.ts:45` ("/contact 301s to /#contact, which opens the suggestion modal"), with "Failed to fetch dynamically imported module" from the dev server. That one failure is not this change's: it fails identically in this container with the original config and no other dev server running, and `staging`'s own CI is green. The audit's summary truncates the error, but the 4-to-5-second failure is the lock's signature: on reddoorla/1836dig#76 the same before-run printed the lock message. That PR also carries the mutations: removing `${lockBypass}`, forcing the check false on 8.4, and forcing it true on 8.3.8 each went red. `reuseExistingServer` is left as it was.

## 2026-12-10 — `main` merged into `staging` so the `cross-spawn` fix can be promoted (branch `claude/bring-main-cross-spawn-2026-12-10`)

The 12-10 cockpit flagged this site with one critical and two high advisories, all three in `cross-spawn` (GHSA-ghv9-86vm-4v8m, GHSA-m6qr-m48x-3xhh, GHSA-w3gc-668g-rf8f; Windows-only command and argument injection), reached only through `eslint` in dev tooling. The card asked for a pnpm override. Measured first, it was not needed: `staging`'s lockfile already resolved `cross-spawn` 7.1.2 (Renovate's 12-01 lock-file maintenance), which clears all three (fixed `>=7.1.1`), and only `main` still had 7.0.6. The staging-flow preset sends lock-file maintenance to `staging`, so a transitive fix reaches `main`, which the nightly audits, only through a promotion. The belief corrected: "still present after the lockfile window" did not mean Renovate had failed. It meant the window's output was waiting on `staging`. The operator chose promotion over an override (reddoor-workspace `decisions/2026-12-10-1817-cross-spawn-fixed-on-staging-awaits-promotion.md`).

This merge is the bring-main step before that promotion: `main` 74dfb51 into `staging` c1fe07d by maintenance's `scripts/staging-bring-main.mjs` (it checks that no dependency went back a version on either side, and found none). Re-resolving the lockfile also took 38 package versions that neither branch had, newer in-range releases from the registry, among them `@sveltejs/kit@3.5.2`, `rolldown@1.5.0`, `typescript-eslint@8.75.0`, `vite@8.4.2`. They reach production with the promotion, and this PR's CI and the staging deploy are where they are first exercised. From `main` the merge brings `.github/workflows/renovate.yml`, `.nvmrc`, `pnpm-lock.yaml`. On the merged tree `cross-spawn` is 7.1.2 only, and neither `pnpm audit` nor `pnpm audit --prod` reports any `cross-spawn` advisory. Three moderates remain in the full audit and are out of this card's scope. The promotion PR to `main` is the operator's to merge.

## 2026-12-10 — Privacy policy final: DRAFT flag cleared (`claude/privacy-final`, into `staging`)

The lawyer's review on 12-10 found nothing wrong with the generic policy, and the operator's decision `decisions/2026-12-10-1959-privacy-lawyer-wording-roalson-values-and-gate.md` (answer 2(a)) clears `PRIVACY_POLICY_DRAFT` in `src/lib/privacy/policy.ts`. For a visitor, the "DRAFT: this policy has not yet been reviewed by a lawyer" banner is gone, and `/privacy` no longer carries `<meta name="robots" content="noindex">`, so it is indexable. The owner, contact and effective-date values in `src/routes/privacy/+page.server.ts` are untouched. There is no sitemap, robots route or `capability-index` script in this repo, so nothing else reads the flag; `+page.server.ts` and `+page.svelte` read it only through the banner and the meta, and both follow it.

Belief corrected on contact: the plan assumed a privacy smoke spec and tests that pin the flag. None existed. `tests/smoke/pages.spec.ts` checked the `/privacy` console and meta description and never the banner or the robots tag, and `tests/privacy-render.spec.ts` passes `draft` explicitly both ways, so it never reads the flag. With the flag set back to `true` and no new test, the full `pnpm test` run went 22 passed and 1 failed, and the one failure was the `/contact` modal test, which fails the same way on clean `staging`: no test went red because of the flag. So this change adds one. `tests/smoke/pages.spec.ts` now has "/privacy is the final policy: no DRAFT banner, no noindex", which loads `/privacy` and expects the `privacy-draft` banner and any `noindex` robots meta to be absent. With the flag set back to `true` it goes red (banner count 1, expected 0). The `/contact` test (`tests/smoke/contact-form-e2e.spec.ts:45`) is a pre-existing failure on this container's cold start, unrelated to this change.

Run on the branch with the flag `false`: `pnpm test` passed apart from the `/contact` test above; `tests/privacy-render.spec.ts` and `tests/kit-config.spec.ts` gave 11 passed. Prettier ran on the changed TS files and was clean.

## 2026-12-19 — The privacy page's Turnstile clause keeps its space ("your message and is used", not "messageand")

Ported from reddoorla/reddoor-starter#263. Svelte 5 trims whitespace at a block's edge, so the line break between `{#if s.turnstile}` and "and" vanished, and with Turnstile on a visitor read "goes to Reddoor with your messageand is used to confirm the form came from a real browser". "message" now sits inside both branches, so the space is inside a text node; the lawyer's wording is otherwise unchanged. This repo has no unit test for the page; the check is the deploy preview's rendered text.

## 2026-12-22 — Rendered pages now carry the security headers `netlify.toml` declares (`claude/f05-security-headers`, into `staging`)

Found by the Reddoor-wide review (reddoor-workspace `audits/2026-12-22-reddoor-wide-review/F05/findings.md`, finding F05-03). `netlify.toml` declares six security headers for `/*`, and the file read as "done". Measured on production at 11:17am PT: `/robots.txt` and `/favicon.ico` carried all six, while `/`, `/privacy`, `/health`, `/contact` and the 404 page carried only `strict-transport-security` and `x-content-type-options`. The reason is that every route here is `prerender = false`, so every page is a response from the SvelteKit function, and Netlify's `[[headers]]` rules apply only to files its CDN serves. So any origin could frame the page, and the referrer and permissions policies were the browser's defaults.

The belief corrected: a `[[headers]]` block for `/*` does not cover a server-rendered site's pages. It covers its static files. The config is a view of intent, and only a request to a page shows the state.

`src/hooks.server.ts` is new and sets five of the six on every rendered response (X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy, Cross-Origin-Opener-Policy), each only when the response does not already have it. Strict-Transport-Security is left out on purpose: Netlify adds its own to function responses (`max-age=31536000`, weaker than the declared `max-age=63072000; includeSubDomains; preload`), and setting a second one in the hook risked a doubled header. Getting the declared HSTS value onto pages is not done here. Nor is a Content-Security-Policy, which is separate and larger work (the same finding names it).

`tests/smoke/pages.spec.ts` gains one test per smoke route plus `/does-not-exist`, asserting the five headers. Measured locally: 4 of 4 green; with `src/hooks.server.ts` removed, 4 of 4 red; with only the X-Frame-Options line deleted, 4 of 4 red. The two lists (the hook's and `netlify.toml`'s) are kept in step by hand; nothing checks one against the other.

## 2026-12-22 — The menu button, the four contact fields and the form's error now have accessible names (`claude/f05-accessible-names`, into `staging`)

From the Reddoor-wide review (reddoor-workspace `audits/2026-12-22-reddoor-wide-review/F05/findings.md`, finding F05-07). Axe on the live home page reported `button-name`, critical, at 900 and 390 wide: the mobile menu button is an icon with no text. From the code, the four contact fields had placeholders and no label, so a screen reader or voice control had only the placeholder to go on, which is a weak name that some tools drop once the field has text, and the failure overlay had no live role, so a failed submission told a screen-reader user nothing.

The change is names only, and nothing a sighted visitor sees moves. The menu button gets `aria-label="Open menu"` (the three close buttons already say "Close"). The fields get `aria-label`s that say what their placeholders say (in sentence case), and name and email get `autocomplete`. The error overlay now sits in a `role="alert"`. What was checked is the role: the test reads it from the DOM, and a one-off read of Chromium's accessibility tree during review showed the wrapper as `alert`, `live=assertive`, with the button inside keeping its role. No screen reader was run, and Firefox and Safari were not checked (older Safari dropped `display: contents` elements from its tree). One gap is known and filed (#119): a second failure that answers inside the 400 ms fade reuses the same node, so it is probably not announced again.

The review's diff put `role="alert"` on the overlay's `<button>` itself. ARIA does not allow that role on a button, and it would have replaced the button role, so the alert sits on a new wrapper `<div class="contents">` instead. `contents` matters: the parent is a flex column with `gap-20`, and a plain wrapper becomes a flex item and pushes the form down by the gap. Measured: with `class="contents"` removed, all three error screenshots differ from before; with it, they are identical.

Proof of no visible change: screenshots of the header strip, the open form and the error overlay at 1280, 900 and 390, before and after, 9 of 9 byte-identical (reddoor-workspace `audits/2026-12-22-reddoor-wide-review/F05/evidence/accessible-names/`). The header strip needed a settle loop first: the first frame's background colour animates in, and two runs of the same code differed until the script waited for two matching shots.

`tests/smoke/contact-form-e2e.spec.ts` gains two tests: the names (the menu button by role and name at 390 wide, the fields by label, the two `autocomplete` values), and a submission answered with a 502 by the test that expects `role="alert"` to hold "Something went wrong". Mutations, run on la-homelessness-youth, whose `+page.svelte` diff is identical line for line: one field's `aria-label` removed, the names test goes red; the menu button's removed, the same test goes red; `role="alert"` removed, the alert test goes red. Axe on the deploy preview at 900 and 390 (raw output in the same evidence folder): `button-name` 0 violations; `nested-interactive` still 14 nodes, untouched here.

Left alone on purpose, because each is visible or not settled: `required` on the fields, the error sentence (it says "fill all fields" for every failure, including our own), placeholder contrast (1.72:1), and the THANK YOU announcement (#58).

## 2026-12-26 — CALL 988 and CALL 211 are readable, form results are announced, off-screen frames leave the tab order (`claude/issue-cleanup-16`, into `staging`; closes #55, #56, #58, #75, #119)

The CALL 988 and CALL 211 labels in the help modal were `light-pink` #dc90b8 on `masthead-pink` #ead4df. Re-measured before the edit: 1.72:1, and 2.92:1 under the pointer. They are now `dark-pink` #76062e, 8.16:1, and `night` #001855 on hover, 11.87:1, both from the existing palette. The modal's own headings use #A82D7D, which would have matched better, but it measures 4.49:1 and so misses the 4.5 target by a hair. The operator approved these two buttons only (reddoor-workspace `decisions/2026-12-26-1721-four-hard-to-read-headlines.md`). The links beside them, "text or chat 988" and "Go to 211LA.org", are the same colour at the same 1.72:1 and were left alone for that reason.

Two screen-reader gaps in the contact form. The thank-you's `role="status"` block arrives together with its text, which screen readers often skip, so the modal now also holds an empty `aria-live="polite"` region from the start and fills it on success. It is not `role="status"`, because the fleet's form-e2e probe waits for the first visible one and Playwright counts an `sr-only` box as visible. And a second failure inside the overlay's 400 ms fade reused the same alert node; the overlay is now keyed on the submit, so each attempt that fails inserts a new one. The one visible difference is that on a resubmit the old overlay goes at once instead of fading. No screen reader was run.

`Panel.svelte` makes every frame but the active one `inert`. They were translated off-screen but still focusable, so Tab from frame 1 walked through every link in frame 6. /privacy already had its meta description, the third item of #75.

The smoke suite's `main` and `main article` markers are in the server HTML, so they never proved hydration, although `routes.ts` said they did. Every page route now also waits for `html[data-hydrated]`. The kit-config gate sets `NETLIFY=true`, so an origin configured only on Netlify is caught, and its comments no longer say a set `paths.origin` would make this form answer 403: the form posts JSON, which kit's CSRF check never inspects. `engines.node` is `>=22.17`, what kit 3 needs; Netlify pins 24, so nothing changes there.

One kit 3 change nobody had written down: `version.pollInterval` now defaults to one hour, not 0. An open tab asks for `/_app/version.json` hourly, and after a deploy its next client navigation is a full reload. On a one-page site that is harmless.

Mutations, each put back and seen red: 988's old resting colour and 211's old hover colour; the key removed; the live region mounted together with its text; `inert` removed; `paths.origin` set only when `NETLIFY` is; `data-hydrated` never set. The `/contact` test (`contact-form-e2e.spec.ts:49`) failed once on a cold start with retries off, the flake recorded on 12-10.

## 2026-12-28 — The links beside CALL 988 and CALL 211 are readable too (`claude/issue-cleanup-16-links`, into `staging`)

"text or chat 988" and "Go to 211LA.org" had the colours the CALL labels had before 12-26: `light-pink` on `masthead-pink`, 1.72:1, and 2.92:1 under the pointer. They now take the same pair, `dark-pink` #76062e (8.16:1) and `night` #001855 on hover (11.87:1). They were left alone on 12-26 because the operator's answer, "Only the crisis buttons", was to a question that did not name them. Asked about them by name, he said "Darken them too" (reddoor-workspace `decisions/2026-12-26-2014-la-sites-links-beside-crisis-buttons.md`). The same change is on reddoorla/la-homelessness-youth.

`tests/smoke/help-modal.spec.ts` now checks all four links. The fade on these two runs on the link and not on the label inside it, so the test's wait covers the whole link; waiting on the label alone could have read the colour before a hover had changed it.

## 2026-12-30 — Maintenance tools 0.127.0

With this version a stored form sends Google Analytics one `generate_lead` event, with the form's type and no visitor details. Submissions filed as spam count too. The form shows its own error text for every failed send, so nothing on the page changes.

`main-gate.yml` is the current template: a failure that is not the network's is reported at once instead of after 40 seconds (reddoorla/reddoor-maintenance#1897).

`.gitignore`, `.prettierrc.json` and `lighthouserc.json` match the fleet's shared versions (reddoorla/reddoor-maintenance#1007). The Prettier file loses an override that named the Svelte parser, which the plugin already chooses; no file's formatting changed.

Lands on `staging`. Production gets it at the operator's next staging → main promotion.

## 2026-12-30 — The privacy page says Google Analytics counts sent forms

The site sends Google Analytics one `generate_lead` event for each stored form from 0.127.0. The privacy page now says so where it describes Google Analytics: "It also counts when a contact form is sent, but not what you write in it." The effective date moves to today. The operator approved the sentence for every site that sends the event (reddoorla/reddoor-workspace `decisions/2026-12-29-2145-julia-privacy-lead-event.md`). `privacy-render.spec.ts` now runs in one worker: two workers each started Vite on the same dependency cache, and on a cold cache one of them failed with "new version of the pre-bundle".

The first CI run with the new test went red on 15 smoke specs, all because the home page
answered 500. The privacy spec starts its own Vite server, and it shared the smoke suite's
dependency cache: when both filled a cold cache at once, the site's server was left asking
for files that had been replaced. It had been a matter of timing since the spec was written.
The spec now keeps its own cache.

CodeQL read the new privacy test's tag stripping as an unsafe HTML cleaner and stopped the
promotion on two high alerts. Nothing a visitor runs was involved. The test now splits the
text out between tags instead. Pull requests into `staging` do not run CodeQL, so an alert
like this shows only at the promotion.

## 2027-01-01: the privacy page is dated January 4

The operator merges on Monday, January 4, 2027, so the effective date moves from January 1 to that day. The policy promises a new effective date with each change, and the date has to be the day it goes live. If the promotion to `main` slips past January 4, the date moves again first.
