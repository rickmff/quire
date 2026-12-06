# Optional Account and Authenticated MCP Design

Date: 2026-12-06. Decided by the owner on the same day: **optional account, open catalog**.

## Problem

Step 4 of the core flow says: the user points their agent at a collection through the Quire MCP. Today the
collection lives in `localStorage`, so the agent reaches it only through a link that the user copies
(`/c/<code>`, `quire_get_collection(link)`). marked.dev lets the agent find a collection by name, because the
library lives on the server and the agent signs in with the user's account.

## Goal

A signed-in user says "use my Landing collection" and the agent finds it, with no link to copy. The agent can
also save a component into the library. A visitor without an account loses nothing.

## What marked.dev does (observed 2026-12-06)

- Next.js on Vercel. Clerk for sign-in and as the OAuth authorization server (`clerk.marked.dev`). Neon
  Postgres. Vercel Blob for media.
- `POST https://marked.dev/api/mcp`, Streamable HTTP, stateless. `GET` answers `405`.
- No token: `401` with `WWW-Authenticate: Bearer resource_metadata="https://marked.dev/.well-known/oauth-protected-resource/api/mcp"`.
  Bad token: the same plus `error="invalid_token"`.
- Protected resource metadata: `resource`, `authorization_servers`, `resource_name`,
  `scopes_supported: ["refs:read", "saves:write"]`, `bearer_methods_supported: ["header"]`.
- Clerk metadata: PKCE S256, refresh tokens, device code, public clients, Client ID Metadata Documents.
- Seven tools: `search_refs`, `search_explore`, `get_ref`, `get_explore_ref`, `list_collections`,
  `get_collection`, `save_ref`. Read by default, save on a separate scope, never delete or rename.
- Settings: disconnect the agent, export JSON, delete the account.

## Decisions

1. **Account is optional.** With no session the app behaves exactly as today. Nothing asks for sign-in.
2. **Accounts are off when the Clerk keys are absent.** `ACCOUNTS` in `lib/features.ts` is true only when
   `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` is set. CI, forks and local checkouts without keys build and pass.
3. **One MCP endpoint, two access levels.** `/api/mcp` keeps serving the catalog tools with no token. Library
   tools need a token. Fallback, only if the Phase 0 spike shows a client that cannot handle a `401` in the
   middle of a session: a second endpoint `/api/mcp/me` that requires a token for every request.
4. **Clerk** is the identity provider and the OAuth authorization server. **Neon Postgres** (Vercel
   Marketplace) stores the library.
5. **The server library is one document per user**: the same `Library` object as `localStorage`, validated by
   `cleanLibrary`, with an integer `rev` for optimistic writes.
6. **Scopes:** `library:read` and `library:write`. The first challenge asks for `library:read` only.
   `quire_save_component` answers `403 insufficient_scope` to a token without `library:write`.
7. **The agent adds, never removes.** No tool deletes, renames, moves or creates a collection.
8. **The hand-written protocol in `lib/mcp.ts` stays.** Token checks happen in the route, before `handleRpc`.
9. **The anonymous library is never deleted by sign-in.** Signed-in state uses its own cache key.

## Architecture

| Piece | Where | Role |
| --- | --- | --- |
| Session | `proxy.ts`, `lib/session.ts` | `clerkMiddleware()` protects nothing. `currentUserId()` reads the session. |
| Database | `lib/db.ts`, `lib/libraryStore.ts`, `db/schema.sql` | Table `libraries(user_id, data, rev, updated_at)`. |
| Library API | `app/api/library/route.ts` | `GET` and `PUT` for the signed-in browser. |
| Account API | `app/api/account/route.ts` | `DELETE` removes the library and the Clerk user. |
| Browser sync | `lib/libraryRemote.ts`, `lib/libraryMerge.ts`, `lib/store.ts` | Loads, merges on first sign-in, writes with `rev`, re-reads on focus. |
| MCP auth | `lib/mcpAuth.ts`, `app/.well-known/oauth-protected-resource/api/mcp/route.ts` | Reads the caller from the token, builds challenges, serves the metadata. |
| Library tools | `lib/mcpLibrary.ts` | The five tools below. |

## MCP tools

| Tool | Access | Result |
| --- | --- | --- |
| `quire_list_collections()` | `library:read` | `collections: [{ id, name, icon?, count }]`, `saved`, `unsorted` |
| `quire_get_collection({ collection \| link, limit, offset })` | link: open. `collection` (name or id): `library:read` | name, catalog items as full records with `userNote`, `external`, `missing`, `has_more`, `next_offset`, `next` |
| `quire_search_saved({ query, collection?, limit, offset })` | `library:read` | compact cards of saved items, with paging |
| `quire_get_saved({ id })` | `library:read` | one saved item with its note; the full record when it is a catalog component |
| `quire_save_component({ id \| url, title?, collection?, note? })` | `library:write` | `saved: true \| "already"`, the item, the collection name |

HTTP behaviour of `POST /api/mcp`:

| Case | Response |
| --- | --- |
| No `Authorization`, every call is a catalog call | as today |
| No `Authorization`, at least one call needs a scope | `401`, `WWW-Authenticate: Bearer resource_metadata="<url>", scope="library:read"` |
| `Authorization` present, token invalid or expired | `401`, same header plus `error="invalid_token"` |
| Token valid, a call needs a scope the token lacks | `403`, `WWW-Authenticate: Bearer error="insufficient_scope", scope="<granted + missing>", resource_metadata="<url>"` |
| Token valid and sufficient | `200` |

A batch is judged as a whole: one call that needs a missing scope rejects the request.

## Data

```sql
create table if not exists libraries (
  user_id text primary key,
  data jsonb not null,
  rev integer not null default 1,
  updated_at timestamptz not null default now()
);
```

First sign-in on a browser (no cache under `quire:v1:<userId>`):

| Server | Anonymous library | Result |
| --- | --- | --- |
| empty | has items | upload the anonymous library |
| has items | empty | use the server library |
| has items | has items | `mergeLibraries(anonymous, server)`, then upload |

Later sign-ins on the same browser never merge the anonymous library again. Sign-out switches the store back
to `quire:v1`.

Merge rules: two bookmarks are the same when they share `ref`, or, with no `ref`, the same normalized `url`.
The server copy wins; a missing `note` or `collectionId` is filled from the anonymous copy. Two collections
are the same when their trimmed, lower-cased names match; the server id wins and anonymous bookmarks are
re-pointed.

## Security

- The token audience must be the MCP resource URL. A token for another Clerk application is refused.
- Every database call takes the user id from the session or the token. No route or tool accepts a user id.
- Tokens never appear in a response, a log line or a URL.
- Library tools have a per-user rate limit in addition to the per-IP limit.
- Notes and titles are user content: tool results label them, as source files are labelled today.
- `/api/library` validates with `cleanLibrary` and caps the body at 1 MB.

## Phases

| Phase | Deliverable | Plan |
| --- | --- | --- |
| 0 | PRs 80 and 81 merged, collection link PR opened, OAuth spike on a preview deployment | `plans/2026-12-06-account-library.md`, Task 0 |
| 1 | Account and server library | `plans/2026-12-06-account-library.md` |
| 2 | MCP with sign-in, read only | `plans/2026-12-06-account-mcp.md`, Tasks 1 to 5 |
| 3 | The agent saves | `plans/2026-12-06-account-mcp.md`, Tasks 6 to 8 |
| 4 | `/mcp` page, per-client pages, setup in Settings | plan to be written when the copy is agreed |

## Out of scope

Workspaces, a monthly search quota, pricing, preview images inside tool results, deleting through the agent.

## Open questions

- Does each client (Claude Code, Cursor, Codex) start sign-in on a `401` from `tools/call`? Task 0 answers.
- Does Clerk expose an API to list and revoke one user's OAuth grants? Phase 3, Task 8 checks before building.
- Clerk and Neon prices and free limits were not checked.
