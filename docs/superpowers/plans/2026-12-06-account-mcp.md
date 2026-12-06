# Authenticated MCP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A signed-in user's agent lists, reads and searches the user's library by name through the Quire MCP, and saves a component into it, while the catalog tools stay open to everyone.

**Architecture:** `POST /api/mcp` reads an optional OAuth token (Clerk), decides which scopes the batch needs, and answers `401` or `403` with a `WWW-Authenticate` challenge before any tool runs. Library tools live in `lib/mcpLibrary.ts` and read the server library through `libraryStore`. The hand-written protocol in `lib/mcp.ts` does not change shape.

**Tech Stack:** Next.js 16.4, `@clerk/nextjs` (server), Zod 4, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-06-account-mcp-design.md`

**Depends on:** PR 81 (the `quire_*` tools), the collection link PR (`quire_get_collection(link)`), and `plans/2026-12-06-account-library.md` (Tasks 1, 3 and 5). Read the spec's "Spike result" first: if it selects the fallback, every "`/api/mcp`" below that concerns library tools becomes `/api/mcp/me`, and Task 2's rule "no token on a library call" becomes "no token on any call".

## Global Constraints

- No code comments. Repo docs in English.
- Scopes are exactly `library:read` and `library:write`.
- The resource URL is `process.env.QUIRE_MCP_RESOURCE_URL ?? "https://quire.fyi/api/mcp"`. The token audience must equal it.
- The metadata URL is `<origin of the resource URL>/.well-known/oauth-protected-resource/api/mcp`.
- With `ACCOUNTS` false, library tools are not listed and not callable, and the metadata route answers `404`.
- Tool names start with `quire_`. New tools follow PR 81: Zod input, `outputSchema`, `structuredContent`, a `next` hint, errors that name the next step.
- No tool deletes, renames, moves or creates a collection.
- A token never appears in a response body, a log line or a URL.
- `MAX_IDS` (20) is the page ceiling for collection reads.
- Keep `skills/quire/` and `docs/mcp.md` in step with `lib/mcpTools.ts`.
- Commits are authored as HENRIQUE MATOS <rickmff@gmail.com>, with no co-author or session trailers.
- Each task ends with `npm run check`. The last task of each phase also runs `npm run build`.

## Review Focus

- User A's token asks for a collection id that belongs to user B: the answer is "not found" with A's own collection names, never B's data. Test in Task 4 (`never reads another user's library`).
- A batch mixes an open call and a library call with no token: the whole request is `401`, and no open call runs. Test in Task 2.
- A valid token on a catalog-only request: works as today. Test in Task 2.
- Two collections share a name: the tool refuses and lists both with their ids. Test in Task 4.
- An agent saves the same component twice: one bookmark, the second answer says `"already"`. Test in Task 6.

---

## File Structure

| File | Responsibility |
| --- | --- |
| `lib/mcpAuth.ts` | `readCaller`, `challenge`, `RESOURCE_URL`, `METADATA_URL`, `SCOPES` |
| `app/.well-known/oauth-protected-resource/api/mcp/route.ts` | the protected resource metadata |
| `lib/mcpTools.ts` | `ToolDef` gains `scope`; `Ctx` gains `caller`; `neededScopes` |
| `lib/mcpLibrary.ts` | the library tools and their pure helpers |
| `lib/mcpShapes.ts` | output shapes of the library tools |
| `app/api/mcp/route.ts` | reads the caller, applies the HTTP table of the spec |
| `lib/rateLimit.ts` | a per-user limit |

---

## Phase 2: read only

### Task 1: `mcpAuth`

**Files:**
- Create: `lib/mcpAuth.ts`, `lib/mcpAuth.test.ts`

**Interfaces:**
- Produces:

```ts
export const SCOPES = ["library:read", "library:write"] as const;
export type Scope = (typeof SCOPES)[number];
export type Caller = { userId: string; scopes: string[] };
export type Verify = (req: Request, audience: string) => Promise<Caller | null>;
export const RESOURCE_URL: string;
export const METADATA_URL: string;
export function readCaller(req: Request, verify?: Verify): Promise<Caller | "invalid" | null>;
export function challenge(kind: "missing" | "invalid" | "scope", scopes: string[], headers?: Record<string, string>): Response;
```

- `readCaller` returns `null` when there is no `Authorization` header or `!ACCOUNTS`, `"invalid"` when the header is present and `verify` returns `null` or throws, otherwise the `Caller`.
- The default `verify` calls `(await clerkClient()).authenticateRequest(req, { acceptsToken: "oauth_token", audience })` and maps an authenticated state to `{ userId, scopes }`.

- [ ] **Step 1: Write the failing tests**

```ts
it("returns null with no Authorization header and does not call verify", async () => {
  expect(await readCaller(new Request("http://x"), verify)).toBeNull();
  expect(verify).not.toHaveBeenCalled();
});

it("returns invalid when the token does not verify or verify throws", async () => {
  verify.mockResolvedValueOnce(null);
  expect(await readCaller(withToken("bad"), verify)).toBe("invalid");
  verify.mockRejectedValueOnce(new Error("down"));
  expect(await readCaller(withToken("bad"), verify)).toBe("invalid");
});

it("passes the resource URL as the audience", async () => {
  await readCaller(withToken("t"), verify);
  expect(verify.mock.calls[0][1]).toBe(RESOURCE_URL);
});

it("builds the three challenges", () => {
  const meta = `resource_metadata="${METADATA_URL}"`;
  const missing = challenge("missing", ["library:read"]);
  expect(missing.status).toBe(401);
  expect(missing.headers.get("www-authenticate")).toBe(`Bearer ${meta}, scope="library:read"`);
  const invalid = challenge("invalid", ["library:read"]);
  expect(invalid.status).toBe(401);
  expect(invalid.headers.get("www-authenticate")).toBe(`Bearer ${meta}, error="invalid_token", scope="library:read"`);
  const scope = challenge("scope", ["library:read", "library:write"]);
  expect(scope.status).toBe(403);
  expect(scope.headers.get("www-authenticate")).toBe(
    `Bearer error="insufficient_scope", scope="library:read library:write", ${meta}`,
  );
});

it("never echoes the token", async () => {
  const res = challenge("invalid", ["library:read"]);
  expect(await res.text()).not.toContain("bad");
});
```

- [ ] **Step 2:** Run `npx vitest run lib/mcpAuth.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement. Challenge bodies are `{ "error": "A valid access token is required." }`, `{ "error": "The access token is invalid or expired." }` and `{ "error": "This tool needs more access. Sign in again to grant it." }`.
- [ ] **Step 4:** Run the test. Expected: PASS.
- [ ] **Step 5:** Commit: `Read the MCP caller from an OAuth token`.

### Task 2: Scopes on tools and the route gate

**Files:**
- Modify: `lib/mcpTools.ts`, `lib/mcp.ts`, `app/api/mcp/route.ts`, `lib/mcp.test.ts`
- Create: `app/.well-known/oauth-protected-resource/api/mcp/route.ts`, `app/api/mcp/route.test.ts`

**Interfaces:**
- Consumes: `readCaller`, `challenge`, `Caller`, `Scope` (Task 1).
- Produces, in `lib/mcpTools.ts`:
  - `ToolDef` gains `scope?: Scope | ((args: Record<string, unknown>) => Scope | undefined)` and `writes?: boolean`.
  - `Ctx` becomes `{ base: string; caller?: Caller }`.
  - `export function neededScopes(batch: unknown[]): Scope[]` (unique, in `SCOPES` order; reads `params.name` and `params.arguments` of each `tools/call`).
  - `TOOL_LIST` annotations: `readOnlyHint: !t.writes`, `idempotentHint: !t.writes`.
- Metadata route `GET` → `{ resource, authorization_servers: ["https://<QUIRE_CLERK_HOST>"], resource_name: "Quire", scopes_supported: ["library:read", "library:write"], bearer_methods_supported: ["header"] }` with `access-control-allow-origin: *`; `OPTIONS` → `204`.
- CORS on `/api/mcp`: add `authorization` to `access-control-allow-headers` and expose `www-authenticate`.

- [ ] **Step 1: Write the failing tests.** In `lib/mcp.test.ts`, test `neededScopes` with two stub `ToolDef`s (one with `scope: "library:read"`, one with a function scope): a batch with neither returns `[]`, a batch with both returns `["library:read", "library:write"]` once each, and a non-`tools/call` message adds nothing. In `app/api/mcp/route.test.ts`, mock `readCaller` from `@/lib/mcpAuth`, mock `neededScopes` from `@/lib/mcpTools` to return `["library:read"]` for `quire_list_collections` and `["library:write"]` for `quire_save_component`, and mock `handleRpc` from `@/lib/mcp` to push the tool name to `ran`. The route tests then do not depend on Tasks 3 to 6.

```ts
it("answers a catalog call with no token as before", async () => {
  const res = await POST(rpc(call("quire_list_libraries")));
  expect(res.status).toBe(200);
});

it("answers 401 with a library:read challenge when a library call has no token", async () => {
  const res = await POST(rpc(call("quire_list_collections")));
  expect(res.status).toBe(401);
  expect(res.headers.get("www-authenticate")).toContain('scope="library:read"');
});

it("rejects the whole batch and runs nothing", async () => {
  const res = await POST(rpc([call("quire_list_libraries"), call("quire_list_collections")]));
  expect(res.status).toBe(401);
  expect(ran).toEqual([]);
});

it("answers 401 invalid_token for a bad token, even on a catalog call", async () => {
  caller = "invalid";
  const res = await POST(rpc(call("quire_list_libraries"), "bad"));
  expect(res.status).toBe(401);
  expect(res.headers.get("www-authenticate")).toContain('error="invalid_token"');
});

it("answers 403 when the token lacks the scope, naming granted and missing scopes", async () => {
  caller = { userId: "u1", scopes: ["library:read"] };
  const res = await POST(rpc(call("quire_save_component", { id: "magicui/magic-card" }), "t"));
  expect(res.status).toBe(403);
  expect(res.headers.get("www-authenticate")).toContain('scope="library:read library:write"');
});

it("runs a catalog-only request that carries a valid token", async () => {
  caller = { userId: "u1", scopes: ["library:read"] };
  await POST(rpc(call("quire_list_libraries"), "t"));
  expect(ran).toEqual(["quire_list_libraries"]);
});

it("lists tools with no token", async () => {
  const res = await POST(rpc({ jsonrpc: "2.0", id: 1, method: "tools/list" }));
  expect(res.status).toBe(200);
});
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement `scope`, `writes`, `neededScopes`, the `Ctx` change, and the gate in the route, in this order after the body is parsed: `caller = await readCaller(req)`; `"invalid"` → `challenge("invalid", …)`; `needed = neededScopes(batch)`; needed and no caller → `challenge("missing", ["library:read"])`; a needed scope not in `caller.scopes` → `challenge("scope", [...caller.scopes, ...missing])`; else `ctx = { base, caller }`.
- [ ] **Step 4:** Implement the metadata route (`404` when `!ACCOUNTS`).
- [ ] **Step 5:** Run the tests. Expected: PASS.
- [ ] **Step 6:** Commit: `Gate library tools behind an OAuth challenge`.

### Task 3: Library helpers and `quire_list_collections`

**Files:**
- Create: `lib/mcpLibrary.ts`, `lib/mcpLibrary.test.ts`
- Modify: `lib/mcpShapes.ts`, `lib/mcpTools.ts` (append the library tools to `TOOLS` when `ACCOUNTS`)

**Interfaces:**
- Consumes: `store.getLibrary` (library plan, Task 3), `Caller`, `tool`, `Refusal`.
- Produces, in `lib/mcpLibrary.ts`:
  - `type Read = (userId: string) => Promise<Library>` (an empty library when there is no row)
  - `export function libraryTools(read: Read, change: Change): ToolDef[]` so tests inject fakes; `lib/mcpTools.ts` calls it with the real store.
  - `export function findCollection(lib: Library, nameOrId: string): Collection` (throws `Refusal`).
  - `CollectionsOut = { collections: { id, name, icon?, count }[], saved: number, unsorted: number, next: string }`.

- [ ] **Step 1: Write the failing tests**

```ts
it("lists collections with counts, the total and the unsorted count", async () => {
  const out = await run("quire_list_collections", {}, u1);
  expect(out.structuredContent).toMatchObject({
    collections: [{ id: "c1", name: "Landing", count: 2 }, { id: "c2", name: "Dashboards", count: 0 }],
    saved: 3,
    unsorted: 1,
  });
});

it("tells a user with an empty library what to do next", async () => {
  const out = await run("quire_list_collections", {}, empty);
  expect(out.structuredContent.next).toContain("quire_search_components");
});

it("finds a collection by id, then by name without case or outer spaces", () => {
  expect(findCollection(lib, "c1").name).toBe("Landing");
  expect(findCollection(lib, "  landing ").id).toBe("c1");
});

it("refuses an unknown collection and lists the user's own names", () => {
  expect(() => findCollection(lib, "Nope")).toThrow(/Landing, Dashboards/);
});

it("refuses an ambiguous name and lists the ids", () => {
  expect(() => findCollection(twoLandings, "Landing")).toThrow(/c1.*c9/);
});
```

- [ ] **Step 2:** Run `npx vitest run lib/mcpLibrary.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement. Description of `quire_list_collections`: "The signed-in user's collections, with how many components each holds. Needs sign-in. Read one with quire_get_collection."
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `List the user's collections over MCP`.

### Task 4: `quire_get_collection` by name, `quire_search_saved`, `quire_get_saved`

**Files:**
- Modify: `lib/mcpLibrary.ts`, `lib/mcpLibrary.test.ts`, `lib/mcpShapes.ts`, `lib/mcpTools.ts` (the existing link tool moves its record-building into a shared function)

**Interfaces:**
- Consumes: the collection link decoder and its output builder from the collection link PR; `full`, `card`, `findComponent`, `search` from `lib/catalog`.
- Produces:
  - `quire_get_collection` input: `{ link?: string, collection?: string, limit: 1..20 (default 20), offset: ≥0 (default 0) }`, exactly one of `link` and `collection`. `scope: (args) => (args.collection ? "library:read" : undefined)`. `collection` also accepts `"saved"` (everything) and `"unsorted"`.
  - Output adds `total`, `has_more`, `next_offset?` to the link tool's output. Catalog items are `full` records with `userNote`. Bookmarks without `ref` go under `external: { id, url, title, library, install?, userNote? }[]`.
  - `quire_search_saved` input: `{ query: string (1..200), collection?: string, limit: 1..20 (default 10), offset }`. Matches, case-insensitive, on title, library, tags, note, type and collection name. Output: `{ total, count, offset, has_more, next_offset?, items: SavedCard[] }` where `SavedCard = { id, title, library, collection?: string, ref?: string, url, userNote? }`.
  - `quire_get_saved` input `{ id: string }` (the bookmark id from a card). Output: the `SavedCard` plus `component` (the `full` record) when `ref` resolves.

- [ ] **Step 1: Write the failing tests**

```ts
it("reads a collection by name with full records and the user's note", async () => {
  const out = (await run("quire_get_collection", { collection: "Landing" }, u1)).structuredContent;
  expect(out.name).toBe("Landing");
  expect(out.items[0]).toMatchObject({ id: "magicui/magic-card", userNote: "hero card" });
  expect(out.external).toEqual([expect.objectContaining({ url: "https://example.com/x" })]);
});

it("pages a collection", async () => {
  const out = (await run("quire_get_collection", { collection: "saved", limit: 2 }, big)).structuredContent;
  expect(out).toMatchObject({ total: 5, has_more: true, next_offset: 2 });
});

it("still reads a link with no caller", async () => {
  const out = await run("quire_get_collection", { link }, undefined);
  expect(out.isError).toBeUndefined();
});

it("refuses both or neither of link and collection", async () => {
  expect((await run("quire_get_collection", {}, u1)).isError).toBe(true);
  expect((await run("quire_get_collection", { link, collection: "Landing" }, u1)).isError).toBe(true);
});

it("never reads another user's library", async () => {
  const out = await run("quire_get_collection", { collection: "c-of-u2" }, u1);
  expect(out.isError).toBe(true);
  expect(JSON.stringify(out)).not.toContain("u2-secret-note");
  expect(reads).toEqual(["u1"]);
});

it("searches saved items by note and by collection name", async () => {
  expect(ids(await run("quire_search_saved", { query: "hero" }, u1))).toEqual(["b1"]);
  expect(ids(await run("quire_search_saved", { query: "landing" }, u1))).toEqual(["b1", "b2"]);
});

it("returns one saved item with its catalog record", async () => {
  const out = (await run("quire_get_saved", { id: "b1" }, u1)).structuredContent;
  expect(out.component.id).toBe("magicui/magic-card");
});

it("labels notes as user content", async () => {
  const out = await run("quire_get_collection", { collection: "Landing" }, u1);
  expect(out.structuredContent.notice).toMatch(/notes are the user's text/i);
});
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. The `next` hint of `quire_get_collection` reads: "Build with these components. Read code with quire_get_component_source(id). If the collection does not cover a section, search the catalog with quire_search_components and tell the user. When you finish, list the components you used with library and link."
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `Read and search the user's saved components over MCP`.

### Task 5: Per-user limit, docs, skill, evals, e2e

**Files:**
- Modify: `lib/rateLimit.ts`, `lib/rateLimit.test.ts`, `app/api/mcp/route.ts`, `docs/mcp.md`, `docs/architecture.md`, `docs/mcp-evals.xml`, `skills/quire/SKILL.md`, `components/gallery/Agents*.tsx`, `AGENTS.md`, `CHANGELOG.md`, `e2e/gallery.spec.ts`

**Interfaces:**
- Produces: `ROUTE_LIMITS.library = { max: 120, windowMs: MINUTE }`; `rateLimitedKey(key: string, route: RouteLimit, extraHeaders?, cost?): Response | null`. The route calls it with `caller.userId` when the batch needs a scope, with `cost` = number of library calls.

- [ ] **Step 1: Write the failing tests**

```ts
it("limits by key, apart from the address limit", () => {
  for (let i = 0; i < 120; i++) expect(rateLimitedKey("u1", "library")).toBeNull();
  expect(rateLimitedKey("u1", "library")!.status).toBe(429);
  expect(rateLimitedKey("u2", "library")).toBeNull();
});
```

```ts
test("the MCP asks for sign-in on a library tool and serves its metadata", async ({ request }) => {
  test.skip(!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY, "accounts are off");
  const res = await request.post("/api/mcp", {
    data: { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "quire_list_collections", arguments: {} } },
  });
  expect(res.status()).toBe(401);
  const meta = /resource_metadata="([^"]+)"/.exec(res.headers()["www-authenticate"])![1];
  const doc = await (await request.get(new URL(meta).pathname)).json();
  expect(doc.scopes_supported).toEqual(["library:read", "library:write"]);
});
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement the limit and wire it in the route.
- [ ] **Step 4:** Docs. `docs/mcp.md`: the tool table, the HTTP table from the spec, the scopes. `docs/architecture.md`: why the gate is in the route and why a batch is judged whole. `docs/mcp-evals.xml`: three questions that need a library tool. `skills/quire/SKILL.md`: "when the user names a collection, call `quire_list_collections` then `quire_get_collection`". Agents page: under each client command, the sign-in step (`claude mcp login quire`, `codex mcp login quire`) marked optional, "to read your own collections".
- [ ] **Step 5:** By hand, with Clerk dev keys: in Claude Code, "list my Quire collections" → sign-in → the names; "build a hero with my Landing collection" → the agent reads it by name.
- [ ] **Step 6:** Run `npm run check` and `npm run build`. Expected: PASS.
- [ ] **Step 7:** Commit: `Document and limit the signed-in MCP tools`.

---

## Phase 3: the agent saves

### Task 6: `quire_save_component`

**Files:**
- Modify: `lib/mcpLibrary.ts`, `lib/mcpLibrary.test.ts`, `lib/mcpShapes.ts`
- Create: `lib/bookmarkFrom.ts`, `lib/bookmarkFrom.test.ts` (move the catalog-component-to-bookmark mapping out of `components/app/useLibraryActions.ts` so the browser and the server share it)

**Interfaces:**
- Consumes: `store.changeLibrary`, `findCollection`, `findComponent`, `safeUrl` from `lib/net.ts`, `uid`.
- Produces:
  - `bookmarkFrom(c: CatalogComponent, now: number): Bookmark` in `lib/bookmarkFrom.ts`; `useLibraryActions` uses it.
  - `quire_save_component` input: `{ id?: string, url?: string, title?: string (≤200), collection?: string, note?: string (≤2000) }`, exactly one of `id` and `url`; `title` is required with `url`. `scope: "library:write"`, `writes: true`.
  - Output: `{ saved: true | "already", item: SavedCard, collection: string | null, next: string }`.

- [ ] **Step 1: Write the failing tests**

```ts
it("saves a catalog component into Unsorted", async () => {
  const out = (await run("quire_save_component", { id: "magicui/magic-card" }, writer)).structuredContent;
  expect(out).toMatchObject({ saved: true, collection: null });
  expect(stored("u1").bookmarks.at(-1)).toMatchObject({ ref: "magicui/magic-card", collectionId: null });
});

it("saves into a named collection with a note", async () => {
  await run("quire_save_component", { id: "magicui/magic-card", collection: "landing", note: "for the hero" }, writer);
  expect(stored("u1").bookmarks.at(-1)).toMatchObject({ collectionId: "c1", note: "for the hero" });
});

it("does not save twice", async () => {
  await run("quire_save_component", { id: "magicui/magic-card" }, writer);
  const out = (await run("quire_save_component", { id: "magicui/magic-card" }, writer)).structuredContent;
  expect(out.saved).toBe("already");
  expect(stored("u1").bookmarks.filter((b) => b.ref === "magicui/magic-card")).toHaveLength(1);
});

it("refuses an unknown collection, lists the names and creates nothing", async () => {
  const out = await run("quire_save_component", { id: "magicui/magic-card", collection: "Nope" }, writer);
  expect(out.isError).toBe(true);
  expect(stored("u1").collections.map((c) => c.name)).toEqual(["Landing", "Dashboards"]);
});

it("refuses an unknown component id with the closest ids", async () => {
  expect((await run("quire_save_component", { id: "magicui/magic-crd" }, writer)).content[0].text).toMatch(/magic-card/);
});

it("saves an external link only with an http(s) url and a title", async () => {
  expect((await run("quire_save_component", { url: "javascript:alert(1)", title: "x" }, writer)).isError).toBe(true);
  expect((await run("quire_save_component", { url: "https://ui.example.com/card" }, writer)).isError).toBe(true);
  const ok = await run("quire_save_component", { url: "https://ui.example.com/card", title: "Card" }, writer);
  expect(ok.structuredContent.saved).toBe(true);
});
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. The server does not fetch the external URL. Description: "Saves a catalog component (by id) or an external link into the signed-in user's library, into Unsorted or a named collection. Needs the library:write permission; the client asks the user for it the first time. Never deletes, renames, moves or creates a collection."
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `Let the agent save a component into the library`.

### Task 7: The gallery shows what the agent saved

**Files:**
- Modify: `lib/libraryRemote.ts`, `lib/libraryRemote.test.ts`, `components/app/AccountSync.tsx`

**Interfaces:**
- Produces: `connectLibrary(userId, api, wait, onRemoteAdds?: (added: Bookmark[]) => void)`. Called after a focus re-read brings bookmarks whose ids were not in the local library.

- [ ] **Step 1: Write the failing test**

```ts
it("reports bookmarks that arrived from the server on focus", async () => {
  const seen = vi.fn();
  api.server = { library: remote, rev: 3 };
  connectLibrary("u1", api, 800, seen);
  await flush();
  api.server = { library: { ...remote, bookmarks: [...remote.bookmarks, fromAgent] }, rev: 4 };
  window.dispatchEvent(new Event("focus"));
  await flush();
  expect(seen).toHaveBeenCalledWith([fromAgent]);
});
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement, and have `AccountSync` show the existing toast: "1 component saved from outside this tab" (plural for more).
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `Show components saved by the agent`.

### Task 8: Connected agents

- [ ] **Step 1:** Read Clerk's current docs for listing and revoking a user's OAuth grants (Backend API and the `UserProfile` component). Write the finding in the spec under "Open questions".
- [ ] **Step 2:** If `UserProfile` already shows connected applications with a revoke control: link to it from the Agents page ("Manage connected agents") and stop.
- [ ] **Step 3:** Otherwise, if the Backend API lists and revokes grants: write a short follow-up plan for a "Connected agents" list on the Agents page (`GET` and `DELETE /api/account/agents`), and execute it as its own PR.
- [ ] **Step 4:** If neither exists: document on the Agents page and the privacy page that deleting the account revokes every agent, and that a single agent is disconnected in that client's own MCP settings.
- [ ] **Step 5:** Update `docs/mcp.md`, `CHANGELOG.md`. Run `npm run check` and `npm run build`. Commit: `Explain how to disconnect an agent`.

---

## Owner checklist before production

- In Clerk, OAuth applications → Settings: "Allow public clients to connect" on, "Include Audience" on, `library:read` and `library:write` in "Allowed scopes for dynamic clients".
- In Clerk, Agents → MCP servers: add `https://quire.fyi/api/mcp`.
- Set `QUIRE_MCP_RESOURCE_URL` in Vercel only if the endpoint is not `https://quire.fyi/api/mcp`.
- Check that Cloudflare does not strip the `WWW-Authenticate` header and does not cache `/.well-known/oauth-protected-resource/api/mcp` across deployments.
