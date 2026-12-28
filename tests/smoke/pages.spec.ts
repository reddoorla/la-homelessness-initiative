import { test, expect, type Page, type ConsoleMessage } from "@playwright/test";
import { smokeRoutes } from "./routes";

// Console messages we don't care about. Add patterns here only after seeing them
// in CI and confirming they aren't actionable. Patterns are matched against both
// the message text and the offending resource URL — Chromium's "Failed to load
// resource" text omits the URL, so URL matching catches third-party network noise.
const ALLOWED_CONSOLE_PATTERNS: RegExp[] = [
  // Vimeo iframe embeds + their CDN telemetry endpoints occasionally 403 from
  // cloud IPs due to bot detection.
  /vimeo/i,
  // Turnstile (Cloudflare) telemetry occasionally surfaces in console.
  /turnstile|challenges\.cloudflare/i,
];

function attachConsoleWatcher(page: Page, extraAllowed: RegExp[] = []) {
  const errors: string[] = [];
  const allowed = [...ALLOWED_CONSOLE_PATTERNS, ...extraAllowed];
  const isAllowed = (s: string) => !!s && allowed.some((re) => re.test(s));

  page.on("console", (msg: ConsoleMessage) => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    const url = msg.location()?.url ?? "";
    if (isAllowed(text) || isAllowed(url)) return;
    errors.push(`[console.error] ${text}${url ? ` (${url})` : ""}`);
  });

  page.on("pageerror", (err) => {
    if (isAllowed(err.message)) return;
    errors.push(`[pageerror] ${err.message}`);
  });

  return errors;
}

// The first navigation can meet a cold dev server that compiles for well over the
// default 30 s before it hydrates (contact-form-e2e.spec.ts has the same allowance).
test.describe.configure({ timeout: 90_000 });

for (const route of smokeRoutes) {
  test(`${route.path} (${route.name}) loads with no console errors`, async ({ page }) => {
    const errors = attachConsoleWatcher(page);
    const response = await page.goto(route.path, {
      waitUntil: "domcontentloaded",
    });
    expect(response?.status(), `HTTP status for ${route.path}`).toBe(route.expectStatus ?? 200);
    if (route.hydrationMarker) {
      await expect(
        page.locator(route.hydrationMarker),
        `hydration marker "${route.hydrationMarker}" on ${route.path}`,
      ).toBeVisible();
      // Set by +layout.svelte's onMount, so only a page the client took over has it.
      await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
    }
    expect(errors, `console errors on ${route.path}`).toEqual([]);
  });
}

// netlify.toml's [[headers]] reach only CDN-served files, and every route here is
// rendered by the SvelteKit function, so src/hooks.server.ts sets the same
// headers on rendered responses. Without the hook a page can be framed by any
// origin. `/does-not-exist` covers the error path, which the hook also wraps.
for (const path of [...smokeRoutes.map((r) => r.path), "/does-not-exist"]) {
  test(`${path} is served with the security headers netlify.toml declares`, async ({ request }) => {
    const headers = (await request.get(path)).headers();
    expect(headers["x-frame-options"]).toBe("SAMEORIGIN");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["permissions-policy"]).toBe(
      "camera=(), microphone=(), geolocation=(), interest-cohort=()",
    );
    expect(headers["cross-origin-opener-policy"]).toBe("same-origin");
  });
}

// The fleet render check fails a site whose served HTML for any route lacks a
// non-empty <meta name="description"> (reddoor-maintenance src/audits/browser.ts,
// parsed from the raw HTML, i.e. what crawlers see). Every HTML route, the ones
// with a hydration marker, must carry one in its SSR output (P1-97, #81).
for (const route of smokeRoutes.filter((r) => r.hydrationMarker)) {
  test(`${route.path} (${route.name}) serves a non-empty meta description`, async ({ request }) => {
    const html = await (await request.get(route.path)).text();
    const tag = html.match(/<meta\b[^>]*\sname=["']description["'][^>]*>/i)?.[0];
    expect(tag, `meta description tag on ${route.path}`).toBeTruthy();
    const content = tag?.match(/\scontent=(["'])(.*?)\1/i)?.[2] ?? "";
    expect(content.trim(), `meta description content on ${route.path}`).not.toBe("");
  });
}

test("404 page renders the custom error component", async ({ page }) => {
  // The browser logs a top-level "Failed to load resource: 404" for the page
  // itself — expected on a 404 route, not a bug. Allow it here.
  const errors = attachConsoleWatcher(page, [/Failed to load resource.*404/i]);
  const response = await page.goto("/this-uid-does-not-exist", {
    waitUntil: "domcontentloaded",
  });
  expect(response?.status()).toBe(404);
  // src/routes/+error.svelte renders `<h1>{page.status}</h1>` → "404".
  await expect(page.getByText("404", { exact: false }).first()).toBeVisible();
  expect(errors).toEqual([]);
});

test("/ carries the Search Console verification tag", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator('head meta[name="google-site-verification"]')).toHaveAttribute(
    "content",
    "SxgTLP4VyWHWcz3BeKJ2CyLdcr_NO3WPqkwGTKWWTWg",
  );
});

// The policy is final (decision 2026-12-10-1959, answer 2(a)): a visitor sees
// no DRAFT banner, and the page does not ask search engines to skip it.
test("/privacy is the final policy: no DRAFT banner, no noindex", async ({ page }) => {
  await page.goto("/privacy", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { level: 1, name: "Privacy Policy" })).toBeVisible();
  await expect(page.getByTestId("privacy-draft")).toHaveCount(0);
  await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0);
});
