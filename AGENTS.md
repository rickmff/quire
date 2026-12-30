# Quire

- Do not write code comments. `bun run check:comments` fails on them in CI. What the code cannot say goes in
  the file for its subject under `docs/`, listed in `docs/architecture.md`.
- Before you finish, run `bun run check`, `bun run build` and `bun run check:bundle`.

## Where things live

| Path | What it holds |
| --- | --- |
| `app/` | Next.js routes. `app/page.tsx` is the landing, `app/app/layout.tsx` mounts the gallery once for every `/app/...` view, `app/add/` is the extension's save page, `app/api/*` are the server routes (catalog, MCP, import, meta, source, capture). |
| `components/App.tsx` | The gallery's composition root: it wires the hooks below to the parts below and holds only UI state (dialog, palette, search bar). |
| `components/app/` | The gallery shell: `Sidebar`, `TopBar`, `CommandMenu`, `CollectionView`, `Toast`, dialogs, and the hooks `useViewRoute`, `useGalleryData` (what each view shows), `useLibraryActions` (every change to the library), `useFilterRoute` (the gallery filter in the address), `useShortcuts`, `useGridKeys`, `useToast`, and `agent.ts` (the UI SDK agent that browser agents reach through WebMCP). |
| `components/gallery/` | The component grid and its card, the family, type and interaction filters (`Filters`), previews and live frames, the hover live demo (`useCardLive`), `keepFrames` (moves cards without reloading their frames), the variants ring, the detail drawer, the Sites and Agents pages. |
| `components/` (top level) | The landing: the WebGL hero (`Quire3D`, `quire3d/shader.ts`), `StartLink`, wordmark and social links. `components/ui/` holds the shadcn-based primitives. |
| `lib/` | Logic with no markup. Browser state: `store.ts` (the library in localStorage), `useCatalog.ts`, `useIntro.ts`, `media.ts`. Shared rules: `view.ts` (views and their URLs), `filters.ts` (the gallery filter), `groups.ts`, `types.ts` and `motion.ts` (taxonomy), `libraries.ts`, `stage.ts` (where live demos load from). Server only: `net.ts` (the `Net` and `Transport` services), `capped.ts`, `mcp.ts` (protocol), `mcpTools.ts`, `mcpArgs.ts`, `mcpCards.ts` and `mcpGuide.ts` (tools, argument check, result cards, resources and prompts; they run without Effect), `mcpSchemas.ts` and `mcpShapes.ts` (input and output Effect schemas, for `mcpToolList.json` and the tests), `source.ts` (the `Source` service and the runtime of the source routes), `capture.ts` (the `Capture` service and the runtime of the capture routes), `limiter.ts` (the in-memory limiter), `rateLimit.ts` (the `RateLimit` service on top of it), `security.ts` (cross-site check and the security log line), `logLine.ts` (the JSON log line), `github.ts` (the `GitHub` service and the runtime of the import workflow's steps). |
| `lib/effect/` | The Effect base for server code: `serverConfig.ts` (every server environment variable; `limiter.ts` also reads `QUIRE_PROXY_SECRET` for `/api/mcp`), `log.ts` (server logs and the security log as JSON lines) and `runtime.ts` (the core server layer, the memo map every runtime shares, `routeRunner` and `runRoute` for route handlers). `docs/architecture.md` has the rules. |
| `lib/catalog/` | The curated catalog: `data.json` (generated), its Effect Schema (checked when the catalog is built and in the tests, not at runtime), the shadcn registry schemas, search and facets. |
| `scripts/` | The catalog build (`build-catalog.ts`, `catalog/build.ts`, `catalog/git.ts`, `catalog/sources.ts`), the library import (`import-library.ts`, `import/`, `catalog/imported.json`) and the preview capture (`capture-catalog.ts`), which are Effect programs that Bun runs (`scripts/tsconfig.json` type-checks them), the MCP tool list (`mcp-tool-list.ts`, `bun run mcp:tools`), the comment check and the bundle check (`check-bundle.mjs`: no Effect in the browser or in what `/api/mcp` loads). |
| `stage/` | The preview stage that builds live demos into `public/stage/` and records previews into `public/previews/`, which `bun run previews:upload` sends to Vercel Blob (the folder is not in Git). |
| `capture/`, `extension/` | The optional capture service and the Chrome extension. |
| `e2e/` | Playwright end-to-end tests. Unit tests sit next to the code they test, as `*.test.ts`. |
| `skills/quire/` | The agent skill that `npx skills add rickmff/quire --skill quire` installs. Keep its MCP tool names and motion rules in step with `lib/mcpTools.ts`. |
| `docs/architecture.md` | The index of the files under `docs/` that say why things are the way they are: state diagrams, values kept in step, config reasons. |
| `docs/user-adds.md` | The paused features that let a visitor add components by link, and the one flag (`lib/features.ts`) that turns them on. |

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
