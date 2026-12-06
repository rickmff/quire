# Account and Server Library Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A visitor can sign in, and a signed-in user's library lives on the server and follows them across browsers, while a visitor without an account sees no change.

**Architecture:** Clerk holds the session (`proxy.ts` protects nothing). One Postgres row per user holds the same `Library` object that `localStorage` holds, with a `rev` for optimistic writes. `lib/store.ts` stays the single source for the UI; `lib/libraryRemote.ts` switches its storage key on sign-in and mirrors writes to `/api/library`.

**Tech Stack:** Next.js 16.4, React 19, `@clerk/nextjs`, `@neondatabase/serverless`, Zod 4, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-06-account-mcp-design.md`

## Global Constraints

- No code comments (`npm run check:comments`). Reasons go in `docs/architecture.md`.
- Repo docs in English.
- Read the matching guide in `node_modules/next/dist/docs/` before writing a route, `proxy.ts` or a layout.
- UI controls come from `@ui-sdk/react`, following the Vercel UI SDK skill.
- `ACCOUNTS` is false when `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` is unset. With `ACCOUNTS` false: no Clerk code runs, no sign-in control renders, `/api/library` and `/api/account` answer `404`, and every existing test passes unchanged.
- The anonymous library key is `quire:v1`. The signed-in cache key is `quire:v1:<userId>`.
- The request body of `PUT /api/library` is capped at `1_000_000` bytes.
- Commits are authored as HENRIQUE MATOS <rickmff@gmail.com>, with no co-author or session trailers.
- The Clerk identifiers in this plan (`clerkMiddleware`, `auth`, `ClerkProvider`, `Show`, `SignInButton`, `UserButton`, `clerkClient().authenticateRequest`) come from Clerk's docs as read on 2026-12-06. The `@neondatabase/serverless` API was not checked: read its README before Task 3, Step 5.
- Each task ends with `npm run check`. The last task also runs `npm run build`.
- Every merged task is also applied to the local checkout (see project instructions), committed there, not pushed.

## Review Focus

- A browser that was signed in, deleted bookmarks, then signs in again: the anonymous library is not merged a second time and deleted bookmarks do not come back. Test in Task 5 (`skips the anonymous merge when the user cache exists`).
- Two tabs write at once: the second `PUT` gets `409`, merges and retries; neither change is lost. Test in Task 5 (`retries after a conflict with both changes kept`).
- The network is down while signed in: the UI keeps working from the cache and the write is sent on the next change or focus. Test in Task 5 (`keeps the local change when the write fails`).
- A `PUT` body that is valid JSON but not a library, or larger than 1 MB: `400` or `413`, nothing stored. Tests in Task 4.
- A signed-out request to `/api/library`: `401`, with no library data. Test in Task 4.

---

## File Structure

| File | Responsibility |
| --- | --- |
| `lib/features.ts` | adds `ACCOUNTS` |
| `lib/csp.ts` | builds the Content-Security-Policy string, with the Clerk hosts when accounts are on |
| `proxy.ts` | `clerkMiddleware()` when `ACCOUNTS`, pass-through otherwise |
| `lib/session.ts` | `currentUserId()` |
| `db/schema.sql`, `scripts/db-migrate.mjs` | the `libraries` table and the command that applies it |
| `lib/db.ts` | the Neon adapter that implements `LibraryRows` |
| `lib/libraryStore.ts` | `getLibrary`, `putLibrary`, `changeLibrary`, `deleteLibrary` over `LibraryRows` |
| `lib/libraryMerge.ts` | `mergeLibraries` |
| `app/api/library/route.ts` | `GET`, `PUT` |
| `app/api/account/route.ts` | `DELETE` |
| `lib/store.ts` | adds `ANON_KEY`, `switchLibrary`, `onLibraryWrite`, `replaceLibrary` |
| `lib/libraryRemote.ts` | `connectLibrary` |
| `components/app/AccountSync.tsx`, `components/app/AccountButton.tsx` | wire Clerk to the store; the sign-in control |
| `app/privacy/page.tsx` | the privacy page |

---

### Task 0: Base and OAuth spike (no code merged)

This task is a gate. Its output is one paragraph added to the spec under "Spike result".

**Needs from the owner:** PRs 80 and 81 merged; a Clerk application (development instance) with "Allow public clients to connect" on, and its two keys in the Vercel preview environment.

- [ ] **Step 1:** After PRs 80 and 81 merge, open the collection link PR from `/mnt/project-files/collection-agent/collection-link.bundle` on a fresh branch from `main`.
- [ ] **Step 2:** On a throwaway branch, add a tool `quire_whoami` that returns the user id, and make `POST /api/mcp` answer `401` with `WWW-Authenticate: Bearer resource_metadata="<origin>/.well-known/oauth-protected-resource/api/mcp", scope="profile"` when that tool is called with no token. Serve the metadata route. Verify tokens with `clerkClient().authenticateRequest(req, { acceptsToken: "oauth_token", audience })`.
- [ ] **Step 3:** Deploy the branch as a preview. For each of Claude Code, Cursor and Codex: add the server, call `quire_search_components` (expect: works, no sign-in), then ask for `quire_whoami` (expect: sign-in opens, then the user id returns).
- [ ] **Step 4:** Record per client: sign-in started on its own, needed a manual command (which), or failed. Write the result in the spec. If any client failed, the spec's fallback applies and the MCP plan uses `/api/mcp/me`.
- [ ] **Step 5:** Delete the throwaway branch. Nothing from it merges.

---

### Task 1: `ACCOUNTS` flag, CSP and session plumbing

**Files:**
- Modify: `lib/features.ts`, `next.config.ts`, `app/app/layout.tsx`, `.env.example`, `package.json`
- Create: `lib/csp.ts`, `lib/csp.test.ts`, `proxy.ts`, `lib/session.ts`

**Interfaces:**
- Produces: `ACCOUNTS: boolean` in `lib/features.ts`; `contentSecurityPolicy(opts: { dev: boolean; clerkHost?: string }): string` in `lib/csp.ts`; `currentUserId(): Promise<string | null>` in `lib/session.ts`.
- Env: `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `QUIRE_CLERK_HOST` (the Clerk frontend API host, for example `clerk.quire.fyi`).

- [ ] **Step 1: Write the failing test** in `lib/csp.test.ts`

```ts
it("keeps today's policy when there is no Clerk host", () => {
  const p = contentSecurityPolicy({ dev: false });
  expect(p).toContain("script-src 'self' 'unsafe-inline'");
  expect(p).toContain("connect-src 'self'");
  expect(p).not.toContain("clerk");
});

it("adds the Clerk host and the challenge frame when accounts are on", () => {
  const p = contentSecurityPolicy({ dev: false, clerkHost: "clerk.quire.fyi" });
  expect(p).toContain("script-src 'self' 'unsafe-inline' https://clerk.quire.fyi https://challenges.cloudflare.com");
  expect(p).toContain("connect-src 'self' https://clerk.quire.fyi");
  expect(p).toContain("frame-src 'self' https://challenges.cloudflare.com");
});
```

- [ ] **Step 2:** Run `npx vitest run lib/csp.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3:** Move the policy array from `next.config.ts` into `contentSecurityPolicy` in `lib/csp.ts`, unchanged for the no-host case. `next.config.ts` calls it with `clerkHost: process.env.QUIRE_CLERK_HOST`. Check the directive list against Clerk's CSP guide before finishing; add only what that guide requires.
- [ ] **Step 4:** Add `export const ACCOUNTS = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);` to `lib/features.ts`.
- [ ] **Step 5:** Install `@clerk/nextjs`. Create `proxy.ts`: default export is `clerkMiddleware()` when `ACCOUNTS`, otherwise a function that returns `NextResponse.next()`; `config.matcher` is the matcher from the Clerk quickstart. It protects no route.
- [ ] **Step 6:** Create `lib/session.ts`: `currentUserId()` returns `null` when `!ACCOUNTS`, otherwise `(await auth()).userId` from `@clerk/nextjs/server`.
- [ ] **Step 7:** In `app/app/layout.tsx`, wrap the gallery in `<ClerkProvider>` only when `ACCOUNTS`. The landing (`app/page.tsx`) stays without Clerk.
- [ ] **Step 8:** Add the three env names to `.env.example`.
- [ ] **Step 9:** Run `npm run check` with no Clerk env set. Expected: PASS, and `npm run test:e2e` unchanged on CI.
- [ ] **Step 10:** Commit: `Add the accounts flag, the Clerk session and its CSP hosts`.

---

### Task 2: `mergeLibraries`

**Files:**
- Create: `lib/libraryMerge.ts`, `lib/libraryMerge.test.ts`

**Interfaces:**
- Consumes: `Library`, `Bookmark`, `Collection`, `normalizeUrl` from `lib/store.ts`; `cleanLibrary` from `lib/libraryShape.ts`.
- Produces: `mergeLibraries(local: Library, remote: Library): Library`.

- [ ] **Step 1: Write the failing tests**

```ts
const bm = (over: Partial<Bookmark>): Bookmark => ({
  id: "b1", url: "https://a.dev/x", title: "X", library: "a", tags: [], collectionId: null, createdAt: 1, ...over,
});
const lib = (bookmarks: Bookmark[], collections: Collection[] = []): Library => ({ version: 1, bookmarks, collections });

it("keeps one copy of a catalog component saved on both sides, the remote one", () => {
  const out = mergeLibraries(lib([bm({ id: "l", ref: "magicui/magic-card" })]), lib([bm({ id: "r", ref: "magicui/magic-card" })]));
  expect(out.bookmarks.map((b) => b.id)).toEqual(["r"]);
});

it("matches bookmarks without ref by normalized url", () => {
  const out = mergeLibraries(lib([bm({ id: "l", url: "https://a.dev/x/" })]), lib([bm({ id: "r", url: "https://a.dev/x" })]));
  expect(out.bookmarks).toHaveLength(1);
});

it("fills a missing remote note and collection from the local copy", () => {
  const out = mergeLibraries(
    lib([bm({ id: "l", ref: "a/b", note: "mine", collectionId: "c1" })], [{ id: "c1", name: "Landing", createdAt: 1 }]),
    lib([bm({ id: "r", ref: "a/b" })]),
  );
  expect(out.bookmarks[0]).toMatchObject({ id: "r", note: "mine", collectionId: "c1" });
  expect(out.collections.map((c) => c.name)).toEqual(["Landing"]);
});

it("joins collections with the same name and re-points local bookmarks to the remote id", () => {
  const out = mergeLibraries(
    lib([bm({ id: "l", ref: "a/b", collectionId: "c-local" })], [{ id: "c-local", name: " landing ", createdAt: 1 }]),
    lib([], [{ id: "c-remote", name: "Landing", createdAt: 2 }]),
  );
  expect(out.collections).toEqual([{ id: "c-remote", name: "Landing", createdAt: 2 }]);
  expect(out.bookmarks[0].collectionId).toBe("c-remote");
});

it("keeps remote order first, then local-only items", () => {
  const out = mergeLibraries(lib([bm({ id: "l", ref: "a/only-local" })]), lib([bm({ id: "r", ref: "a/only-remote" })]));
  expect(out.bookmarks.map((b) => b.id)).toEqual(["r", "l"]);
});

it("returns the other side when one side is empty", () => {
  const one = lib([bm({})]);
  expect(mergeLibraries(lib([]), one)).toEqual(one);
  expect(mergeLibraries(one, lib([]))).toEqual(one);
});
```

- [ ] **Step 2:** Run `npx vitest run lib/libraryMerge.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement `mergeLibraries`. Identity key: `ref` when set, else `normalizeUrl(url) ?? url`. `mode`, `sources` and `siteOrder` come from `remote` when set, else from `local`. Pass the result through `cleanLibrary`.
- [ ] **Step 4:** Run the test. Expected: PASS.
- [ ] **Step 5:** Commit: `Merge an anonymous library into an account library`.

---

### Task 3: `libraryStore` and the database

**Files:**
- Create: `db/schema.sql`, `scripts/db-migrate.mjs`, `lib/db.ts`, `lib/libraryStore.ts`, `lib/libraryStore.test.ts`
- Modify: `package.json` (script `db:migrate`, dependency `@neondatabase/serverless`), `vitest.config.mts` (add `lib/db.ts` to `coverage.exclude`), `.env.example` (`DATABASE_URL`)

**Interfaces:**
- Produces, in `lib/libraryStore.ts`:

```ts
export type Stored = { data: Library; rev: number };
export type LibraryRows = {
  read(userId: string): Promise<Stored | null>;
  write(userId: string, data: Library, expectedRev: number): Promise<number | null>;
  remove(userId: string): Promise<void>;
};
export function libraryStore(rows: LibraryRows): {
  getLibrary(userId: string): Promise<Stored | null>;
  putLibrary(userId: string, data: Library, expectedRev: number): Promise<{ rev: number } | { conflict: Stored | null }>;
  changeLibrary(userId: string, fn: (l: Library) => Library): Promise<Stored>;
  deleteLibrary(userId: string): Promise<void>;
};
```

- `write` returns the new `rev`, or `null` when `expectedRev` does not match. `expectedRev` `0` means "no row yet".
- `lib/db.ts` exports `rows: LibraryRows` (Neon) and `store = libraryStore(rows)`.

- [ ] **Step 1: Write the failing tests** in `lib/libraryStore.test.ts`, against an in-memory `LibraryRows` built in the test file

```ts
it("creates the row at rev 1 and reads it back", async () => {
  expect(await s.putLibrary("u1", one, 0)).toEqual({ rev: 1 });
  expect(await s.getLibrary("u1")).toEqual({ data: one, rev: 1 });
});

it("refuses a stale rev and returns what is stored", async () => {
  await s.putLibrary("u1", one, 0);
  expect(await s.putLibrary("u1", two, 0)).toEqual({ conflict: { data: one, rev: 1 } });
});

it("keeps users apart", async () => {
  await s.putLibrary("u1", one, 0);
  expect(await s.getLibrary("u2")).toBeNull();
});

it("changeLibrary starts from an empty library and retries once after a conflict", async () => {
  const racing = raceOnce(rows, "u1", one);
  const out = await libraryStore(racing).changeLibrary("u1", (l) => ({ ...l, bookmarks: [...l.bookmarks, extra] }));
  expect(out.data.bookmarks.map((b) => b.id)).toEqual([...one.bookmarks.map((b) => b.id), extra.id]);
});

it("changeLibrary gives up after three conflicts", async () => {
  await expect(libraryStore(alwaysConflict).changeLibrary("u1", (l) => l)).rejects.toThrow("library is busy");
});

it("stores only what cleanLibrary keeps", async () => {
  await s.putLibrary("u1", { ...one, junk: 1 } as never, 0);
  expect((await s.getLibrary("u1"))!.data).toEqual(one);
});
```

- [ ] **Step 2:** Run `npx vitest run lib/libraryStore.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement `libraryStore`. `putLibrary` and `changeLibrary` pass data through `cleanLibrary`; a value that `cleanLibrary` rejects throws `"not a library"`.
- [ ] **Step 4:** Write `db/schema.sql` with the table from the spec, and `scripts/db-migrate.mjs` that runs it against `DATABASE_URL`.
- [ ] **Step 5:** Implement `rows` in `lib/db.ts` with `neon(process.env.DATABASE_URL)`. `write` with `expectedRev === 0` is `insert ... on conflict do nothing returning rev`; otherwise `update ... set data = $2, rev = rev + 1, updated_at = now() where user_id = $1 and rev = $3 returning rev`.
- [ ] **Step 6:** Run the tests. Expected: PASS.
- [ ] **Step 7:** Commit: `Store one library document per user in Postgres`.

---

### Task 4: `/api/library` and `/api/account`

**Files:**
- Create: `app/api/library/route.ts`, `app/api/library/route.test.ts`, `app/api/account/route.ts`, `app/api/account/route.test.ts`

**Interfaces:**
- Consumes: `currentUserId` (Task 1), `store` (Task 3), `rateLimited(req, "write")`, `readCapped`.
- Produces:
  - `GET /api/library` → `200 { library: Library | null, rev: number }` (`rev` `0` when there is no row).
  - `PUT /api/library` with `{ library, rev }` → `200 { rev }`, or `409 { library, rev }` with the stored state.
  - `DELETE /api/account` → `204` after `store.deleteLibrary(userId)` and `clerkClient().users.deleteUser(userId)`.
  - All three: `404` when `!ACCOUNTS`, `401 { error: "signed-out" }` with no session, `cache-control: no-store`.

- [ ] **Step 1: Write the failing tests.** Mock `@/lib/session` and `@/lib/db` with `vi.mock`.

```ts
it("answers 401 with no library data when signed out", async () => {
  userId = null;
  const res = await GET(new Request("http://x/api/library"));
  expect(res.status).toBe(401);
  expect(await res.json()).toEqual({ error: "signed-out" });
});

it("returns null and rev 0 for a new user", async () => {
  expect(await (await GET(req())).json()).toEqual({ library: null, rev: 0 });
});

it("stores a library and returns the new rev", async () => {
  expect(await (await PUT(put({ library: one, rev: 0 }))).json()).toEqual({ rev: 1 });
});

it("answers 409 with the stored state on a stale rev", async () => {
  await PUT(put({ library: one, rev: 0 }));
  const res = await PUT(put({ library: two, rev: 0 }));
  expect(res.status).toBe(409);
  expect(await res.json()).toEqual({ library: one, rev: 1 });
});

it("answers 400 for a body that is not a library", async () => {
  expect((await PUT(put({ library: { nope: true }, rev: 0 }))).status).toBe(400);
});

it("answers 413 for a body over 1 MB", async () => {
  expect((await PUT(put({ library: one, rev: 0, pad: "x".repeat(1_000_001) }))).status).toBe(413);
});

it("deletes the library and the Clerk user", async () => {
  expect((await DELETE(del())).status).toBe(204);
  expect(deleted).toEqual({ library: "u1", clerk: "u1" });
});
```

- [ ] **Step 2:** Run the two test files. Expected: FAIL.
- [ ] **Step 3:** Implement both routes. `export const runtime = "nodejs"`, `dynamic = "force-dynamic"`. `PUT` requires `rev` to be a non-negative integer.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Commit: `Serve the signed-in library and account deletion`.

---

### Task 5: Browser store and remote sync

**Files:**
- Modify: `lib/store.ts`, `lib/store.test.tsx`
- Create: `lib/libraryRemote.ts`, `lib/libraryRemote.test.ts`

**Interfaces:**
- Produces, in `lib/store.ts`:
  - `export const ANON_KEY = "quire:v1"`
  - `export function switchLibrary(key: string): void` (changes the storage key, re-reads, notifies)
  - `export function hasStoredLibrary(key: string): boolean`
  - `export function replaceLibrary(lib: Library): void` (writes without calling write listeners)
  - `export function onLibraryWrite(fn: (lib: Library) => void): () => void` (called after `writeLibrary`, not after `replaceLibrary`)
- Produces, in `lib/libraryRemote.ts`:

```ts
export type LibraryApi = {
  get(): Promise<{ library: Library | null; rev: number }>;
  put(library: Library, rev: number): Promise<{ rev: number } | { conflict: { library: Library | null; rev: number } }>;
};
export function connectLibrary(userId: string, api?: LibraryApi, wait?: number): () => void;
```

- `connectLibrary` returns `disconnect`, which stops listening and calls `switchLibrary(ANON_KEY)`. `wait` is the write debounce in ms, default `800`.

- [ ] **Step 1: Write the failing store tests** (add to `lib/store.test.tsx`)

```ts
it("switches to another key and back without touching the first library", () => {
  writeLibrary(one);
  switchLibrary("quire:v1:u1");
  expect(readLibrary().bookmarks).toEqual([]);
  writeLibrary(two);
  switchLibrary(ANON_KEY);
  expect(readLibrary()).toEqual(one);
});

it("tells write listeners about writeLibrary but not replaceLibrary", () => {
  const seen = vi.fn();
  const off = onLibraryWrite(seen);
  writeLibrary(one);
  replaceLibrary(two);
  off();
  expect(seen).toHaveBeenCalledTimes(1);
});
```

- [ ] **Step 2: Write the failing sync tests** in `lib/libraryRemote.test.ts` (jsdom; rename to `.test.tsx` if the project split requires it), with a fake `LibraryApi` and `vi.useFakeTimers()`

```ts
it("uploads the anonymous library on first sign-in when the server is empty", async () => {
  writeLibrary(anon);
  connectLibrary("u1", api);
  await flush();
  expect(api.puts).toEqual([{ library: anon, rev: 0 }]);
  expect(localStorage.getItem("quire:v1")).toBe(JSON.stringify(anon));
});

it("uses the server library when the anonymous one is empty", async () => {
  api.server = { library: remote, rev: 3 };
  connectLibrary("u1", api);
  await flush();
  expect(readLibrary()).toEqual(remote);
  expect(api.puts).toEqual([]);
});

it("merges both on first sign-in and uploads the result", async () => {
  writeLibrary(anon);
  api.server = { library: remote, rev: 3 };
  connectLibrary("u1", api);
  await flush();
  expect(api.puts).toEqual([{ library: mergeLibraries(anon, remote), rev: 3 }]);
});

it("skips the anonymous merge when the user cache exists", async () => {
  localStorage.setItem("quire:v1:u1", JSON.stringify(remote));
  writeLibrary(anon);
  api.server = { library: remote, rev: 3 };
  connectLibrary("u1", api);
  await flush();
  expect(readLibrary()).toEqual(remote);
  expect(api.puts).toEqual([]);
});

it("sends a change after the debounce with the current rev", async () => {
  api.server = { library: remote, rev: 3 };
  connectLibrary("u1", api, 800);
  await flush();
  updateLibrary((l) => ({ ...l, bookmarks: [...l.bookmarks, extra] }));
  vi.advanceTimersByTime(799);
  expect(api.puts).toEqual([]);
  vi.advanceTimersByTime(1);
  await flush();
  expect(api.puts[0].rev).toBe(3);
});

it("retries after a conflict with both changes kept", async () => {
  api.server = { library: remote, rev: 3 };
  connectLibrary("u1", api, 0);
  await flush();
  api.server = { library: { ...remote, bookmarks: [...remote.bookmarks, fromOtherTab] }, rev: 4 };
  updateLibrary((l) => ({ ...l, bookmarks: [...l.bookmarks, extra] }));
  await flush();
  const ids = readLibrary().bookmarks.map((b) => b.id);
  expect(ids).toContain(extra.id);
  expect(ids).toContain(fromOtherTab.id);
  expect(api.puts.at(-1)!.rev).toBe(4);
});

it("keeps the local change when the write fails", async () => {
  connectLibrary("u1", api, 0);
  await flush();
  api.fail = true;
  updateLibrary((l) => ({ ...l, bookmarks: [extra] }));
  await flush();
  expect(readLibrary().bookmarks).toEqual([extra]);
});

it("reads the server again on focus when nothing is waiting to be sent", async () => {
  api.server = { library: remote, rev: 3 };
  connectLibrary("u1", api);
  await flush();
  api.server = { library: { ...remote, bookmarks: [...remote.bookmarks, fromAgent] }, rev: 4 };
  window.dispatchEvent(new Event("focus"));
  await flush();
  expect(readLibrary().bookmarks.map((b) => b.id)).toContain(fromAgent.id);
});

it("goes back to the anonymous library on disconnect", async () => {
  writeLibrary(anon);
  api.server = { library: remote, rev: 3 };
  const off = connectLibrary("u1", api);
  await flush();
  off();
  expect(readLibrary()).toEqual(anon);
});
```

- [ ] **Step 3:** Run both files. Expected: FAIL.
- [ ] **Step 4:** Implement the four store exports. `KEY` becomes a module variable that `switchLibrary` sets; the `storage` listener compares against the current key.
- [ ] **Step 5:** Implement `connectLibrary`. Order on connect: read `first = !hasStoredLibrary("quire:v1:" + userId)` and the anonymous library, `switchLibrary`, `api.get()`, then apply the spec's first sign-in table when `first`, or `replaceLibrary(server)` when the server `rev` is known and differs. Server changes are applied with `replaceLibrary`. A conflict merges with `mergeLibraries(current, conflict.library)` and retries, at most three times per change. The default `api` calls `/api/library` with `fetch`.
- [ ] **Step 6:** Run both files. Expected: PASS.
- [ ] **Step 7:** Commit: `Mirror the signed-in library to the server`.

---

### Task 6: Sign-in control, privacy page, delete account

**Files:**
- Create: `components/app/AccountSync.tsx`, `components/app/AccountButton.tsx`, `app/privacy/page.tsx`
- Modify: `components/App.tsx`, `components/app/Sidebar.tsx`, `components/app/CommandMenu.tsx`, `app/sitemap.ts`, `e2e/gallery.spec.ts`

**Interfaces:**
- Consumes: `ACCOUNTS`, `connectLibrary`, Clerk's `useAuth`, `Show`, `SignInButton`, `UserButton` from `@clerk/nextjs`.
- `AccountSync` renders nothing. It calls `connectLibrary(userId)` in an effect when `userId` is set and returns its `disconnect`.

- [ ] **Step 1: Write the failing e2e test** (runs with no Clerk env, the CI default)

```ts
test("the gallery shows no account control when accounts are off", async ({ page }) => {
  await page.goto("/app");
  await expect(page.getByRole("button", { name: "Sign in" })).toHaveCount(0);
});
```

- [ ] **Step 2:** Add `AccountButton` at the bottom of `Sidebar`, rendered only when `ACCOUNTS`: signed out, a quiet "Sign in" button that opens Clerk's modal; signed in, `UserButton`. Under the signed-out button, one line: "Optional. Keeps your library across browsers and lets your agent read it."
- [ ] **Step 3:** Mount `AccountSync` in `components/App.tsx` when `ACCOUNTS`.
- [ ] **Step 4:** Add a "Delete account" command to `CommandMenu`, shown only when signed in. It asks for confirmation in the existing dialog style, calls `DELETE /api/account`, then signs out.
- [ ] **Step 5:** Write `app/privacy/page.tsx`: what is stored (the library document, the account from Clerk), who processes it (Clerk, Neon, Vercel), what the agent can do, export (⌘K) and delete. Link it from the sign-in line and add it to `app/sitemap.ts`.
- [ ] **Step 6:** With Clerk dev keys in `.env.local`, check by hand at `localhost:3000/app`: sign in, see the library upload, open a second browser profile, sign in, see the same library, change a note in one, focus the other, see the change.
- [ ] **Step 7:** Run `npm run check` and `npm run test:e2e` (on CI). Expected: PASS.
- [ ] **Step 8:** Commit: `Add optional sign-in to the gallery`.

---

### Task 7: Documentation and release notes

**Files:**
- Modify: `docs/architecture.md`, `AGENTS.md`, `CHANGELOG.md`, `README.md`, `SECURITY.md`

- [ ] **Step 1:** `docs/architecture.md`: a section "Accounts and the server library" with the first sign-in table, why the document is stored whole, why the anonymous key is never deleted, the `rev` conflict rule, and why `ACCOUNTS` follows the publishable key.
- [ ] **Step 2:** `AGENTS.md` "Where things live": add `proxy.ts`, `db/`, `lib/session.ts`, `lib/db.ts`, `lib/libraryStore.ts`, `lib/libraryMerge.ts`, `lib/libraryRemote.ts`, `lib/csp.ts`, `app/api/library`, `app/api/account`.
- [ ] **Step 3:** `README.md`: the env vars and `npm run db:migrate`. `SECURITY.md`: the new data and its isolation rule. `CHANGELOG.md`: one entry.
- [ ] **Step 4:** Run `npm run check` and `npm run build`. Expected: PASS.
- [ ] **Step 5:** Commit: `Document accounts and the server library`.

---

## Owner checklist before production

- Create the Clerk production instance and the DNS record for `clerk.quire.fyi` on Cloudflare, set to "DNS only".
- Enable Google and email link sign-in in Clerk.
- Install Neon on the Vercel project `quire` (team `rickmffs-projects`) and run `npm run db:migrate`.
- Set `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `QUIRE_CLERK_HOST` and `DATABASE_URL` in Vercel.
- Check Clerk and Neon prices and free limits.
