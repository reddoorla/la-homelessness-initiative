// The privacy page's landmark and meta description must not depend on the draft
// flag. PRIVACY_POLICY_DRAFT is `false` today (the final policy), so the smoke
// suite only ever sees the final render; this spec renders the component server-side with `draft`
// both ways, through the site's own Vite config (so `$lib` and the Svelte
// compiler resolve as they do in a build). It opens no page, so it needs no
// browser. P1-97, #81: the fleet render check marked the site Broken for a
// /privacy with no `<main>` and no `<meta name="description">`.
import { test, expect } from "@playwright/test";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer, type ViteDevServer } from "vite";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

// One worker for the file: two would each start Vite on the same dependency
// cache, and on a cold one the slower worker fails with "new version of the
// pre-bundle".
test.describe.configure({ mode: "default" });

let vite: ViteDevServer;

test.beforeAll(async () => {
  vite = await createServer({
    root: repoRoot,
    configFile: resolve(repoRoot, "vite.config.ts"),
    // Its own dependency cache: on the smoke suite's, whichever server wrote
    // last left the other answering 500 on every page (15 red specs, 12-30).
    cacheDir: resolve(repoRoot, "node_modules/.vite-privacy-spec"),
    logLevel: "silent",
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: "custom",
  });
});

test.afterAll(async () => {
  await vite?.close();
});

async function renderPrivacy(draft: boolean, services: Record<string, boolean> = {}) {
  const { render } = (await vite.ssrLoadModule("svelte/server")) as typeof import("svelte/server");
  const page = await vite.ssrLoadModule("/src/routes/privacy/+page.svelte");
  const { SITE_SERVICES } = await vite.ssrLoadModule("/src/lib/privacy/services.ts");
  return render(page.default, {
    props: {
      data: {
        privacy: {
          legalName: "Example Co",
          contactEmail: "privacy@example.com",
          effectiveDate: "2026-11-03",
          draft,
          services: { ...SITE_SERVICES, ...services },
        },
      },
    },
  });
}

for (const draft of [true, false]) {
  test(`/privacy renders a main landmark and a meta description with draft=${draft}`, async () => {
    const { head, body } = await renderPrivacy(draft);
    const tag = head.match(/<meta\b[^>]*\sname=["']description["'][^>]*>/i)?.[0];
    expect(tag, "meta description tag").toBeTruthy();
    const content = tag?.match(/\scontent=(["'])(.*?)\1/i)?.[2] ?? "";
    expect(content.trim(), "meta description content").not.toBe("");
    const main = body.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1] ?? "";
    expect(main, "main landmark wrapping the whole policy").toMatch(/<article\b[\s\S]*<\/article>/);
    // The draft flag still gates what it is meant to gate.
    expect(head.includes('name="robots"'), "noindex only while draft").toBe(draft);
  });
}

// GA4 gets a `generate_lead` event for each stored message (@reddoorla/maintenance 0.127.0).
test("the policy says Google Analytics counts sent forms, only while the site has a form", async () => {
  // The text between tags and Svelte's comment markers (which hold no ">").
  const words = (html: string) =>
    html
      .split(/<[^>]*>/)
      .join("")
      .replace(/\s+/g, " ");
  expect(words((await renderPrivacy(false)).body)).toContain(
    "use the site. It also counts when a contact form is sent, but not what you write in it. Google sets cookies",
  );
  expect(words((await renderPrivacy(false, { forms: false })).body)).toContain(
    "use the site. Google sets cookies",
  );
});
