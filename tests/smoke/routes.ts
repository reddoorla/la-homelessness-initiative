// Committed per-site smoke manifest. `tests/smoke/pages.spec.ts` iterates this
// list, asserting each route returns its expected status and paints a hydration
// marker with no console errors. This ships the SAFE DEFAULT every reddoor-starter
// clone inherits; each site's figma-slices build grows the list as real routes
// land (add `{ path, name, hydrationMarker }` entries).
//
// NOTE on the default `/` entry: it expects 200, which holds once the clone is
// wired to a real Prismic repo (getByUID("page","home") resolves). On the bare
// placeholder starter, `/` returns 404 (the Prismic lookup throws → error(404)),
// so the `/` case only goes green after Prismic is wired — by design, since the
// gate is about real site health. This site is a bespoke single-page build with
// no shared <footer>, so the content marker is `main`.
//
// `hydrationMarker` is content the server HTML already holds, so seeing it does
// not prove the client took over. pages.spec.ts also waits, on every route with
// a marker, for `html[data-hydrated]`, which `+layout.svelte` sets in onMount.

export type SmokeRoute = {
  /** Route path to visit, e.g. "/" or "/about". */
  path: string;
  /** Human-readable label used in the test title. */
  name: string;
  /** CSS selector asserted visible after load. A route with one is a page, so
   *  it must also hydrate (`html[data-hydrated]`). Default: skip both. */
  hydrationMarker?: string;
  /** Expected HTTP status. Default: 200. */
  expectStatus?: number;
};

export const smokeRoutes: SmokeRoute[] = [
  { path: "/", name: "home", hydrationMarker: "main" },
  // Live function-health probe (src/routes/health/+server.ts) — JSON, so no
  // hydration marker; a 200 proves the endpoint's imports and env reads run.
  { path: "/health", name: "health probe" },
  // GA4's terms require a posted policy that discloses it (src/hooks.client.ts).
  // Its marker is `main article`: the policy must sit inside `main`, because the
  // fleet render check marks a site Broken when a route has no visible
  // `main, [role=main]` (reddoor-maintenance src/audits/browser.ts; P1-97, #81).
  { path: "/privacy", name: "privacy policy", hydrationMarker: "main article" },
];
