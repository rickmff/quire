# Configuration and credits

Why the settings and the pinned versions are what they are, and which outside work Quire uses.

## Config notes

- Quire deploys to Vercel from Git with no `vercel.json`: the framework preset and project settings are enough.
  Every pull request gets a preview deployment.
- Quire is dark only. `app/globals.css` holds one set of colour tokens, the hero shader and the landing deal
  have no light branch, and the stage records one image and one live demo per component, all in
  the dark theme (`theme=dark`). The stage's own libraries still carry their light CSS, because the demos
  are theirs.
- Recorded previews (`public/previews/`) live in Vercel Blob, not in Git. `bun run previews:upload` sends the
  files whose size changed. `next.config.ts` rewrites `/previews/*` to `QUIRE_PREVIEWS_URL` only as a
  fallback, so a local file still wins in development and URLs in `lib/catalog/stage.json` stay relative, which
  keeps the CSP at `'self'`.
- `@vercel/analytics` and `@vercel/speed-insights` load from `/_vercel/`, on the same origin, so the CSP needs no
  extra host. They do nothing outside Vercel.
- CI uses Node 24, the Vercel default.
- `experimental.agentUpgrade` is `false` in `next.config.ts`. With it on, `next dev` appends an upgrade block to
  `AGENTS.md` on every fresh clone, so the first run left a changed file behind. Dependabot and `bun audit` in CI
  already report a Next.js release that fixes an advisory.
- Bun (`packageManager` in `package.json`) installs the packages, from `bun.lock`, and runs the scripts. `@swc/core`'s
  `postinstall` stays blocked: it only fetches a WebAssembly fallback when the native binary is missing. The import
  sandbox installs Bun from npm, because its image ships only Node.
- The production functions run on Node 24, and `engines.node` keeps Vercel there. Bun served the same build no
  faster where it counts: `bun --bun next start` was ready in 743 ms against 706 ms, and the first MCP call took
  35 ms against 28 ms (median of six alternating runs). Warm requests were 6 to 21% faster on Bun, which is under
  1 ms each against a network floor of about 160 ms. Vercel's Bun runtime is in beta and has no bytecode caching,
  which helps Node start.
- `app/layout.tsx` and `components/app/useDropServiceWorkers.ts` remove any service worker on the origin and reload once. Quire
  registers none, but `localhost:3000` is shared by many projects and a stale worker breaks hydration.
- On quire.fyi, Cloudflare adds its managed content-signal block above `app/robots.ts`'s rules.
- `stage/setup.sh` pins `lucide-react@0.577.0` for Animate UI, because lucide-react 1.x dropped the brand
  icons (Github, Facebook) its demos use.
- The command menu is built on [UI SDK](https://ui-sdk.dev) (`@ui-sdk/react`, Apache-2.0). UI SDK is in beta, so
  `@ui-sdk/core` and `@ui-sdk/react` are pinned to one exact version and move together.
- `components/app/agent.ts` creates the UI SDK agent when the module loads, before the gallery renders, because the
  agent only hears components made after it. `App` registers its tools with the browser through WebMCP
  (`document.modelContext`) and does nothing where the browser has none. The command menu's dialog shares one
  controller with the ⌘K button, so an agent sees the closed menu as a component it can open. Commands marked
  `data-agent-confirm` (Delete collection, Import backup) are refused for agents: a person runs them.
- `CommandMenu` closes the dialog inside `flushSync` before it runs a command. While the dialog is open the rest of
  the page is inert, so a command that focuses something outside it, such as the New collection name field, must
  run after the close is committed. It runs in the same task, so keys typed right after Enter reach that field.
  Opening a bookmark stays inside the key or click event, so the browser allows it.
- Commands that open another dialog (Delete collection, Import a site) wait for `onOpenChangeComplete` instead. A
  click that lands while the command menu is still closing does not reach the new dialog, so its confirm button
  would ignore the first click. The e2e test for deleting a collection catches this on a production build.
- `lib/engine.ts` reads which headless library a component's behavior comes from (Radix, Base UI, Headless UI,
  React Aria, UI SDK), first from its name (Animate UI ships `components-radix-*` and `components-base-*`), then from
  its dependencies. `@radix-ui/react-icons` is an icon set, not an engine, so it does not count. `lib/catalog`
  adds the engine when it loads `data.json`, so the catalog build does not have to run again. The map from Quire
  types to UI SDK parts names only paths that `@ui-sdk/react` exports; when the pinned version changes, check it
  against that package's `exports`. The UI SDK prompt links the React docs root, not a page per part, because the
  per-part URLs are not stable in the beta.

## Third-party code and design

- `THIRD_PARTY_NOTICES.md` is written by `bun run notices` (`scripts/catalog/notices.ts`). The repository carries
  the built demos of every library in `public/stage/`, and the MIT license asks for its notice with every copy,
  so each library has its license text in `scripts/catalog/licenses/<id>.txt`, read from the repository at the
  commit the catalog was built from. `scripts/catalog/notices.test.ts` fails when a library in the catalog has no
  license text, or when the file differs from what its sources render. Animate UI is the one curated library
  whose license the import would refuse (MIT with the Commons Clause); the file says how Quire uses it.
- `components/ui/tooltip.tsx` starts from [shadcn/ui](https://ui.shadcn.com) (MIT), restyled with Quire's tokens.
- The button styles in `app/globals.css` (`.btn`, primary, secondary, ghost) are modeled on Clerk's buttons.
