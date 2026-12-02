# Quire core improvements: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Close the security risks and quality gaps that the core review found, without changing what Quire does for
its users.

**Architecture:** Each task touches one boundary only: the stage gets its own origin, the outbound fetch pins the IP it
validated, the source served to agents is tied to the reviewed commit, the MCP counts every call in a batch, and the
import workflow tells a refusal from a failure. The other tasks are pruning and tests.

**Tech Stack:** Next.js 16.4 (App Router, `proxy.ts`), React 19.3, TypeScript 5.9, Vitest 5, Playwright 1.65, Node 24,
`undici` 7, Vercel Workflow e Sandbox.

**Spec:** the "Quire core review" (https://claude.ai/artifact/EF2Ea82Dtnsx9yynsG111c), sections Security, Quality and
Recommendations. Base read: `main` at `ab92f8f`.

## Global Constraints

- No code comments. `npm run check:comments` fails on them. The reasons go in `docs/architecture.md`.
- Files of at most 400 lines (`max-lines` in `eslint.config.mjs`).
- Before you finish each task, `npm run check` and `npm run build` pass.
- Node 24 (`engines`, `.nvmrc`).
- Commits with author and committer `HENRIQUE MATOS <rickmff@gmail.com>`, with no co-author trailers.
- Every change also goes into the maintainer's local checkout (`C:\Users\rickm\Documents\Code`, branch
  `claude/project-thread-y7gis7`), committed locally and not pushed.
- Read the guide in `node_modules/next/dist/docs/` before you use a Next API. This version changed (Middleware is now
  `proxy.ts`).
- If a change alters behavior described in `docs/architecture.md`, update the doc in the same commit.

## Review Focus

1. **A demo that loads an external resource under the new stage CSP.** Every demo that works today must keep working.
   Test: Task 1, `e2e/gallery.spec.ts` "live demo loads under the stage CSP".
2. **A redirect that points to a private IP.** A public site that redirects to `169.254.169.254` must be refused on
   every hop, also with the pinned IP. Test: Task 2, "refuses a redirect hop that resolves to a private address".
3. **An MCP batch that runs over the limit halfway.** A batch larger than what is left must be refused whole with 429,
   with no part run. Test: Task 5, "refuses a batch larger than what is left".
4. **A library with no `ref` in the catalog.** Components of a library imported before Task 3 still have a source.
   Test: Task 3, "falls back to the registry when the library has no ref".

---

### Task 1: Serve the stage from its own origin

The third-party code of the demos leaves the origin that keeps the library in localStorage. Without sync there is no
secret there anymore, so this task lost priority. With `NEXT_PUBLIC_QUIRE_STAGE_ORIGIN` empty, everything stays as it
is today (dev and local).

**Files:**

- Create: `lib/stageOrigin.ts`, `lib/stageOrigin.test.ts`, `proxy.ts`
- Modify: `components/gallery/Preview.tsx:75` and `:121`, `lib/mcp.ts:39`, `next.config.ts` (CSP and stage
  headers), `stage/template/src/main.tsx:51`, `.env.example`, `docs/architecture.md` (Security section, the demos item)
- Test: `lib/stageOrigin.test.ts`, `e2e/gallery.spec.ts`

**Interfaces:**

- Produces:
  - `stageOrigin(env?: string): string` returns the origin without a trailing slash, or `""` when there is none.
  - `stageUrl(src: string, origin?: string): string` joins the origin to a relative `live.src` (`/stage/...`).
  - `isStageMessage(origin: string, here: string, stage: string): boolean` is `origin === (stage || here)`.
  - `routeStage(url: URL, host: string, stage: string): { kind: "next" } | { kind: "notFound" } | { kind: "redirect";
    to: string }`.

- [ ] **Step 1: Write the failing tests** in `lib/stageOrigin.test.ts`

```ts
describe("stageOrigin", () => {
  it("is empty without the variable", () => expect(stageOrigin("")).toBe(""));
  it("drops the trailing slash", () => expect(stageOrigin("https://stage.quire.fyi/")).toBe("https://stage.quire.fyi"));
});
describe("stageUrl", () => {
  it("keeps a relative src on the same origin", () =>
    expect(stageUrl("/stage/a/index.html?c=x", "")).toBe("/stage/a/index.html?c=x"));
  it("prefixes the stage origin", () =>
    expect(stageUrl("/stage/a/index.html?c=x", "https://stage.quire.fyi")).toBe(
      "https://stage.quire.fyi/stage/a/index.html?c=x",
    ));
});
describe("isStageMessage", () => {
  it("accepts the page's own origin without a stage origin", () =>
    expect(isStageMessage("https://quire.fyi", "https://quire.fyi", "")).toBe(true));
  it("accepts only the stage origin when there is one", () => {
    expect(isStageMessage("https://stage.quire.fyi", "https://quire.fyi", "https://stage.quire.fyi")).toBe(true);
    expect(isStageMessage("https://quire.fyi", "https://quire.fyi", "https://stage.quire.fyi")).toBe(false);
  });
});
describe("routeStage", () => {
  const s = "https://stage.quire.fyi";
  it("serves /stage/ on the stage host", () =>
    expect(routeStage(new URL(`${s}/stage/a/index.html`), "stage.quire.fyi", s)).toEqual({ kind: "next" }));
  it("serves nothing else on the stage host", () =>
    expect(routeStage(new URL(`${s}/app`), "stage.quire.fyi", s)).toEqual({ kind: "notFound" }));
  it("sends /stage/ on the app host to the stage host", () =>
    expect(routeStage(new URL("https://quire.fyi/stage/a/index.html?c=x"), "quire.fyi", s)).toEqual({
      kind: "redirect",
      to: `${s}/stage/a/index.html?c=x`,
    }));
  it("does nothing without a stage origin", () =>
    expect(routeStage(new URL("https://quire.fyi/stage/a/"), "quire.fyi", "")).toEqual({ kind: "next" }));
});
```

- [ ] **Step 2: Run** `npx vitest run lib/stageOrigin.test.ts`. Expected: FAIL, module not found.

- [ ] **Step 3: Implement `lib/stageOrigin.ts`** with the four functions above. `stageOrigin` reads
      `process.env.NEXT_PUBLIC_QUIRE_STAGE_ORIGIN` when no argument is given.

- [ ] **Step 4: Run** `npx vitest run lib/stageOrigin.test.ts`. Expected: PASS.

- [ ] **Step 5: Wire the functions into the app**
  - `components/gallery/Preview.tsx`: `src` goes through `stageUrl`; the message filter uses
    `isStageMessage(e.origin, location.origin, stageOrigin())`.
  - `lib/mcp.ts`: `liveDemo` uses `stageUrl(c.live.src, stageOrigin())` when there is an origin, and
    `${base}${c.live.src}` when it is empty.
  - `stage/template/src/main.tsx`: `tell` posts with `targetOrigin` `"*"`. The messages carry only `ready` and
    `escape`, and the app does the check.
  - `proxy.ts`: exports `proxy(request: NextRequest)`, which calls `routeStage` and answers `NextResponse.next()`, 404
    or a 308 redirect. `config.matcher`: `["/stage/:path*", "/((?!_next/).*)"]`.
  - `next.config.ts`: `frame-src 'self'` becomes `frame-src 'self' <stage>` when there is an origin. The
    `/stage/:path*` rule sends `frame-ancestors 'self' <app>` (the app is `https://quire.fyi`, from `lib/seo.ts`), plus
    `default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:
    https:; font-src 'self' data:; connect-src 'self'`.
  - `.env.example`: `NEXT_PUBLIC_QUIRE_STAGE_ORIGIN=`.

- [ ] **Step 6: Rebuild the stage** to pick up the new `main.tsx`: `bash stage/setup.sh && bash stage/build.sh`.
      Expected: each library prints its file count, with no Vite error.

- [ ] **Step 7: Write the e2e test** "live demo loads under the stage CSP" in `e2e/gallery.spec.ts`: hover one card of
      each library (animate-ui, magicui, prestige, uibrik); wait for the card's frame to reach opacity 1; count the
      `securitypolicyviolation` events inside the frame and expect 0. The host switch itself is covered by the
      `routeStage` and `isStageMessage` tests.

- [ ] **Step 8: Run** `npm run build && npm run test:e2e`. Expected: PASS, no CSP violation.

- [ ] **Step 9: Update `docs/architecture.md`**: the item "Live demos in `/stage/` run on the same origin" now says
      that, with the variable set, the demos run on another origin and cannot reach the app's `localStorage`.

- [ ] **Step 10: Commit** `git commit -m "Serve the live demos from their own origin"`

**Maintainer action after the merge:** add `stage.quire.fyi` to the `quire` project on Vercel, create the CNAME in
Cloudflare and set `NEXT_PUBLIC_QUIRE_STAGE_ORIGIN=https://stage.quire.fyi` in Production and Preview.

---

### Task 2: Pin the validated IP in the outbound fetch

Today `safeUrl` resolves DNS and `fetch` resolves it again. A host that changes its IP between the two lookups reaches
the internal network.

**Files:**

- Modify: `lib/net.ts`, `package.json` (`undici` dependency at `^7`)
- Test: `lib/net.test.ts`

**Interfaces:**

- Produces: `guardedLookup(hostname: string, options: object, callback: (err: Error | null, address?: string |
  LookupAddress[], family?: number) => void): void` and an `undici` `Agent` with `connect: { lookup: guardedLookup }`,
  passed as `dispatcher` in every `fetch` of `fetchText`.
- `safeUrl`, `fetchText` and `fetchJSON` keep their signatures.

- [ ] **Step 1: Write the failing tests** in `lib/net.test.ts`, reusing the `node:dns/promises` mock and adding the
      same for `node:dns` (`lookup` with a callback):

```ts
describe("guardedLookup", () => {
  it("passes a public address through", async () => {
    const out = await new Promise((ok) => guardedLookup("public.example", { all: true }, (e, a) => ok([e, a])));
    expect(out).toEqual([null, [{ address: "93.184.216.34", family: 4 }]]);
  });
  it("fails when the name resolves to a private address", async () => {
    const [err] = await new Promise<[Error | null]>((ok) => guardedLookup("rebind.example", { all: true }, (e) => ok([e])));
    expect(err?.message).toBe("blocked-address");
  });
});
it("refuses a redirect hop that resolves to a private address", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 302, headers: { location: "http://metadata.example/" } })));
  expect(await fetchText("https://public.example/")).toBeNull();
});
it("sends every request through the pinned dispatcher", async () => {
  const f = vi.fn(async () => new Response("ok"));
  vi.stubGlobal("fetch", f);
  await fetchText("https://public.example/");
  expect(f.mock.calls[0][1]).toHaveProperty("dispatcher");
});
```

- [ ] **Step 2: Run** `npx vitest run lib/net.test.ts`. Expected: FAIL, `guardedLookup` is not exported.

- [ ] **Step 3: Implement** `guardedLookup` in `lib/net.ts` with `lookup` from `node:dns` (callback, `all: true`),
      refusing with `new Error("blocked-address")` if any address passes `isPrivateAddress`. With
      `QUIRE_SKIP_DNS_CHECK=1`, it does not refuse. Create an `Agent` at the top of the module and pass `dispatcher`
      in `fetchText`.

- [ ] **Step 4: Run** `npx vitest run lib/net.test.ts`. Expected: PASS.

- [ ] **Step 5: Update `docs/architecture.md`** (the `lib/net.ts` item): the connection uses the IP that passed the
      check.

- [ ] **Step 6: Commit** `git commit -m "Pin outbound fetches to the address that passed the check"`

---

### Task 3: Serve agents the source of the reviewed commit

`get_component_source` and `/api/source` read the site's live registry and GitHub `HEAD` today. After this task they
read the commit that the catalog build saw, and the live registry becomes the fallback.

**Files:**

- Modify: `scripts/catalog/git.ts`, `scripts/build-catalog.ts:139-251`, `lib/catalog/schema.ts` (`CatalogLibrary`),
  `lib/catalog/index.ts`, `lib/source.ts`, `lib/mcp.ts:192`, `app/api/source/route.ts:13`, `lib/catalog/data.json`
  (regenerated), `docs/architecture.md` (section "Reading component sites")
- Test: `lib/source.test.ts`

**Interfaces:**

- Produces:
  - `Checkout` gets `ref: string` (the output of `git rev-parse <branch>` in the clone).
  - `CatalogLibrary` gets `ref?: string`.
  - `libraryRef(c: CatalogComponent): string | undefined` in `lib/catalog/index.ts`.
  - `readSource(c: CatalogComponent, ref?: string): Promise<SourceResult | null>`. With `ref`, it tries GitHub first at
    `https://raw.githubusercontent.com/<repo>/<ref>/<path>`, then the registry. Without `ref`, today's order.

- [ ] **Step 1: Write the failing tests** in `lib/source.test.ts`

```ts
it("reads GitHub at the reviewed commit first when the library has a ref", async () => {
  const urls: string[] = [];
  stubFetch((u) => (urls.push(u), new Response("export const A = 1")));
  const out = await readSource(component({ item: "https://r.dev/c.json", repo: "o/r", files: ["a.tsx"] }), "abc123");
  expect(urls[0]).toBe("https://raw.githubusercontent.com/o/r/abc123/a.tsx");
  expect(out?.from).toBe("https://github.com/o/r/tree/abc123");
});
it("falls back to the registry when the library has no ref", async () => {
  const urls: string[] = [];
  stubFetch((u) => (urls.push(u), Response.json({ files: [{ path: "a.tsx", content: "x" }] })));
  await readSource(component({ item: "https://r.dev/d.json", repo: "o/r", files: ["a.tsx"] }));
  expect(urls[0]).toBe("https://r.dev/d.json");
});
```

  (`stubFetch` and `component` follow the helpers the file already uses. Use a different id per test because of the cache.)

- [ ] **Step 2: Run** `npx vitest run lib/source.test.ts`. Expected: FAIL on the two new tests.

- [ ] **Step 3: Implement** `readSource(c, ref)`. The cache key becomes `` `${c.id}@${ref ?? ""}` ``.
      `fromGitHub(repo, paths, ref = "HEAD")` builds `from` as `https://github.com/<repo>/tree/<ref>` when there is a
      ref.

- [ ] **Step 4: Run** `npx vitest run lib/source.test.ts`. Expected: PASS.

- [ ] **Step 5: Carry the ref through the build.** `checkout` returns `ref`; `build-catalog.ts` writes `ref` in each
      `libraries.push`. `libraryRef` reads the `libraryById` map. `lib/mcp.ts` and `app/api/source/route.ts` call
      `readSource(c, libraryRef(c))`.

- [ ] **Step 6: Regenerate the catalog** with `node scripts/build-catalog.ts`. Expected: "4 libraries, 359
      components"; `git diff lib/catalog/data.json` shows only the new `ref` on the 4 libraries and `generatedAt`.

- [ ] **Step 7: Run** `npm run check`. Expected: PASS.

- [ ] **Step 8: Commit** `git commit -m "Serve component source from the commit the catalog reviewed"`

---

### Task 4: (removed)

Sync, the library key, the KV store and Redis left Quire on 2026-12-02, by the maintainer's decision. There is no key
left to harden or rotate.

---

### Task 5: Count every call in an MCP batch against the limit

**Files:**

- Modify: `lib/rateLimit.ts`, `app/api/mcp/route.ts`
- Test: `lib/rateLimit.test.ts`, `lib/rateLimitRoute.test.ts`

**Interfaces:**

- Produces:
  - `createRateLimiter(window, now)` devolve `(client: string, cost?: number) => Verdict`. `cost` defaults to 1.
  - `rateLimited(req, route, extraHeaders?, cost?)`.
- Refusal: when `count + cost > max`, nothing is added and the answer is 429.

- [ ] **Step 1: Write the failing tests**
  - `lib/rateLimit.test.ts`: with `{ max: 5, windowMs: 1000 }`, `limit("a", 3)` passes, `limit("a", 3)` is refused,
    `limit("a", 2)` passes.
  - `lib/rateLimitRoute.test.ts` "refuses a batch larger than what is left": 110 POSTs of one call each to `/api/mcp`
    pass; a batch of 20 calls gets 429 and `handleRpc` does not run (`vi.mock("@/lib/mcp")` with a fake `handleRpc`
    that counts the calls).

- [ ] **Step 2: Run** `npx vitest run lib/rateLimit.test.ts lib/rateLimitRoute.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement.** In the MCP route, parse the body before the limit and pass
      `Array.isArray(body) ? body.length : 1` as the cost. The body size limit stays before the parse.

- [ ] **Step 4: Run** the same tests. Expected: PASS.

- [ ] **Step 5: Commit** `git commit -m "Count every call in an MCP batch against the rate limit"`

---

### Task 6: Tell a license refusal from a failure in the import

**Files:**

- Modify: `workflows/import-library/index.ts:26-41`, `workflows/import-library/steps.ts`
- Test: `workflows/import-library/steps.test.ts` (new)

**Interfaces:**

- Produces: `isLicenseRefusal(log: string | undefined): boolean` in `steps.ts`, true when the log contains
  `license refused:` (the text from `scripts/import-library.ts:115`).
- `phase` throws `Refused` only when `name === "discover" && isLicenseRefusal(r.log)`.

- [ ] **Step 1: Write the failing test**

```ts
it("treats only a license refusal as refused", () => {
  expect(isLicenseRefusal("discover: license refused: Commons Clause.")).toBe(true);
  expect(isLicenseRefusal("discover: could not load https://x.dev. Check the URL")).toBe(false);
  expect(isLicenseRefusal(undefined)).toBe(false);
});
```

- [ ] **Step 2: Run** `npx vitest run workflows`. Expected: FAIL.

- [ ] **Step 3: Implement** `isLicenseRefusal` and use it in `phase`.

- [ ] **Step 4: Run** `npx vitest run workflows`. Expected: PASS.

- [ ] **Step 5: Commit** `git commit -m "Mark an import as refused only when the license is refused"`

---

### Task 7: Prune the dead paths of the catalog build

Every source is `kind: "registry"`. The `manual`, `mdx` and `pages` branches and the `reactbits` path never run.

**Files:**

- Modify: `scripts/catalog/sources.ts` (`kind` only `"registry"`), `scripts/build-catalog.ts` (remove
  `reactBitsCategories`, the `manual` and `mdx`/`pages` branches, and the `manual.json` import), `docs/architecture.md`
  (the "Curated catalog sources" table)
- Delete: `scripts/catalog/manual.json`

- [ ] **Step 1: Confirm nothing uses the branches**: `grep -rn 'kind: "\(mdx\|pages\|manual\)"\|reactbits'
      scripts/catalog/sources.ts scripts/catalog/imported.json`. Expected: no lines.

- [ ] **Step 2: Remove** the branches and the file.

- [ ] **Step 3: Regenerate** with `node scripts/build-catalog.ts`. Expected: "4 libraries, 359 components" and
      `git diff --stat lib/catalog/data.json` with only `generatedAt` (or nothing, if the date is the same).

- [ ] **Step 4: Run** `npm run check`. Expected: PASS.

- [ ] **Step 5: Commit** `git commit -m "Drop catalog source kinds that no library uses"`

---

### Task 8: Contract tests and route coverage

**Files:**

- Create: `skills/quire/skill.test.ts`, `app/api/mcp/route.test.ts`
- Modify: `skills/quire/SKILL.md` (mentions `list_libraries`), `lib/mcp.ts` (exports `TOOL_NAMES: string[]`),
  `vitest.config.mts` (coverage)

**Interfaces:**

- Consumes: the per-batch cost from Task 5.
- Produces: `TOOL_NAMES` in `lib/mcp.ts`, derived from `TOOLS.map((t) => t.name)`.

- [ ] **Step 1: Write the failing tests**
  - `skills/quire/skill.test.ts`: reads `SKILL.md` and expects every name in `TOOL_NAMES` to appear in backticks.
  - `app/api/mcp/route.test.ts`: `GET` gets 405 with `allow: POST`; a 300 KB body gets 413; invalid JSON gets 400
    with `-32700`; a batch of 21 gets 400; `initialize` gets 200 with `serverInfo.name` `quire`; a notification alone
    gets 202.

- [ ] **Step 2: Run** `npx vitest run skills app/api/mcp`. Expected: FAIL (the skill lacks `list_libraries`, and `TOOL_NAMES`
      does not exist).

- [ ] **Step 3: Implement** `TOOL_NAMES` and add `list_libraries` to the tool list in `SKILL.md`.

- [ ] **Step 4: Put the routes under coverage.** In `vitest.config.mts`, `include` gets `"app/api/mcp/**/*.ts"`, with
      `thresholds` `"app/api/**": { lines: 70, statements: 70, functions: 70, branches: 60 }`.

- [ ] **Step 5: Run** `npm test -- --coverage`. Expected: PASS, with no threshold broken.

- [ ] **Step 6: Commit** `git commit -m "Test the MCP route and keep the skill in step with its tools"`

---

## Maintainer actions (outside the code)

| When | Action |
| --- | --- |
| After Task 1 | Domain `stage.quire.fyi` on Vercel, CNAME in Cloudflare, `NEXT_PUBLIC_QUIRE_STAGE_ORIGIN` |
| Any time | In the production project, check that `QUIRE_PROXY_SECRET` and `BLOB_READ_WRITE_TOKEN` are Sensitive and that the Blob token is not in Preview |
| Now | Create `QUIRE_PROXY_SECRET` in the `quire` project (`rickmff` account) and the `x-quire-proxy` Transform Rule in Cloudflare. Today the rate limit counts per Cloudflare IP, so different people share one counter |

## Outside this plan

Each of these needs a decision or a plan of its own before any code:

- Take `public/stage/` out of Git (build in CI or Blob). It fits Task 1, but it changes the import pipeline.
- Search and `recommend` for a catalog 10x larger (synonyms per library or embeddings).
- A test that locks the landing ↔ shader ↔ `lib/deal.ts` values.
- A log drain and alert for `kind: "security"` (needs a paid Vercel plan).
