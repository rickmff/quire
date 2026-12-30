# Changelog

Notable changes to Quire. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the
versions follow [Semantic Versioning](https://semver.org). [CONTRIBUTING.md](CONTRIBUTING.md) says how a release is
cut.

## Unreleased

### Added

- A collection has a "Copy collection for agent" button. It copies one brief that asks the agent to build a page
  with every component in the collection, gives the Quire id of each catalog component, and tells the agent to
  read its code with `quire_get_component_source` in the Quire MCP. The Markdown and JSON exports in the command menu
  now carry the Quire id too.
- The Starred page has a "Copy starred for agent" button. It copies the same brief for every starred component the
  page shows, so the agent can build a page from your stars without a collection.
- SakaniUI joins the catalog: 86 components and 15 block pages from sakaniui.com (MIT), one card per docs page,
  each with a live demo built on the published `@sakaniui/react` package.
- Bklit UI joins the catalog: 21 animated charts (area, bar, candlestick, sankey, gantt, choropleth and more) and
  5 chart blocks from bklit.com (MIT), each with a live demo.
- BoardUI joins the catalog: the 59 free components, blocks, the revenue chart and the chat starter from
  boardui.com (MIT), each with a live demo. Its Pro items are not in the public repository and stay out.

### Changed

- The gallery plays its dealing entrance once per browser session. A refresh or a second visit in the same tab
  shows the cards at once, about 1.5 s sooner. The stills of the first screen load before the rest.

- The gallery answers sooner. Starring a card keeps every live demo running instead of reloading the ones it moves
  past, and keeps the cards already loaded and the scroll position. A filter or a search key shows at once and the
  grid follows right after. With the CPU slowed four times, a star went from about 400 to 190 ms, a family filter
  from 255 to 140 ms and a search key from 160 to 63 ms, and moving the pointer over the sidebar uses about a
  quarter of the main thread it used.
- The catalog, import and capture scripts are Effect programs that Bun runs. The catalog build reads six libraries
  at a time and each repository once per run: with the clones cached a full build went from about 1.1 to 0.45 s,
  and without them from about 5 to 1.1 s, with the same `data.json`. An import's `discover` step went from about
  1.1 to 0.75 s and its catalog step from about 0.5 to 0.3 s. `bun run import` has `--help`, checks the value of
  every flag, and stops with a message when the repository cannot be cloned. Each script takes about 170 ms to
  start, against about 15 ms before, so an import that stops in its first step is about 0.15 s slower. The source
  kinds that no library used (`mdx`, `pages`, `manual`) are gone.
- The MCP answers faster on a new server instance. `/api/mcp` no longer loads Effect: the tool list is generated
  from the Effect schemas into `lib/mcpToolList.json` (`bun run mcp:tools`), and a small checker applies its JSON
  Schema to each call, with a test that holds it to the same answers as Effect Schema. The first call a new instance
  serves went from about 45 to 18 ms and its first `tools/list` from 9 to 4 ms. Search keeps each component's
  lowercased text and breaks ties by title without ICU, so a warm search went from 2.6 to 2.1 ms. Errors in the
  arguments now read like `brief: Missing key`, and the `tech` filter's description names examples and points to
  `quire_get_filters` instead of listing every value. Effect's own MCP server and `HttpApi` were measured for the
  same routes and were slower, so the routes stay plain Next.js handlers.
- Reading a component's code, in the detail drawer and with `quire_get_component_source`, fetches its files at the
  same time. On quire.fyi the first read of a six-file component went from about 820 ms to 280 ms, and a repeat read
  comes from Vercel's CDN in about 80 ms. A request
  that fails in a way that may pass is tried once more, a read that failed is kept for a minute instead of an hour,
  two readers of the same component share one read, and Vercel's CDN keeps a full answer for a day. The network
  code and the source reader are Effect services (`Net`, `Transport`, `Source`).
- Rate limits, the security log and the GitHub client of the import workflow are Effect services (`RateLimit`,
  `GitHub`). The server no longer loads Effect's logger and config modules, which brought file system and stream
  code with them: the first request a new server instance serves is about 9 ms faster, and the first MCP call
  about 2 ms faster. Server logs stay one JSON line each; in Vercel's logs, search for `"kind":"security"`.
- Live previews can load from their own origin (`NEXT_PUBLIC_STAGE_ORIGIN`). Chrome caches nothing a sandboxed
  frame in an opaque origin downloads, so every card fetched its library's demo bundle again; on its own origin
  the first screen of `/app/all-libraries` loads 0.73 MB instead of 2.1 MB, a visit back loads nothing, and cards
  go live about a fifth sooner. Hashed demo files are cached for a year, and the card under the pointer starts its
  live demo before every other card.
- Data that comes from outside Quire is checked with Effect Schema: the MCP tool arguments, the JSON of a library's
  shadcn registry, and the generated catalog, which is checked when it is built and in the tests. The MCP tools
  publish the same limits and defaults as before, and a wrong argument still gets an answer that names the field.
  Warm MCP calls are as fast as before; the first call a new server instance serves takes about 8 ms longer. No
  Effect code reaches the browser, and CI checks that.
- The server starts its move to Effect 4. The status, capture and client error routes run on one Effect runtime,
  the server's environment is read and checked in one place, and production logs are one JSON line per entry.
- Bun replaces npm as the package manager and script runner. `bun.lock` replaces `package-lock.json`, CI installs
  with `bun install --frozen-lockfile`, and the site still runs on Node 24 in production.
- The MCP server follows the Anthropic MCP best-practice skills. Tools are named `quire_*` (the old names still
  work), check their arguments and answer a wrong one with how to fix it, return typed `structuredContent` with an
  output schema, and carry a title and full read-only annotations. `quire_search_components` pages with `offset`
  and `has_more`. The new `quire_get_components` returns up to 20 picked components in one call, and names the ids
  it did not find with the closest ones. The server also offers resources (workflow guide, libraries, one record
  per component), two prompts (`build_ui` and `build_with_components`), and protocol version `2026-07-28` with
  `server/discover`. `docs/mcp-evals.xml` holds ten evaluation questions.
- Scrolling back up the gallery no longer reloads the live previews you just saw. The last 32 previews that left
  the screen stay running (12 on touch screens, none with data saver) and show at once when you come back.
- All libraries and each library no longer show a title above the library row, which named the same view twice.
- The libraries moved to the top of the gallery, as a row of text where the families were, and the families and
  types moved to the sidebar as a tree. Picking a library narrows the tree to what it has: a family or type with
  no components in it is not listed. The list of categories under each library in the sidebar is gone, and its
  old addresses redirect to the library with that filter.
- The gallery filters by what a component is. A row of families (Effects, Inputs, Data and so on) and a row of
  the selected family's types replace the trigger chips, each with its count. All libraries always opens with a
  family selected, Effects by default, and mixes the libraries. Interaction (Hover, Click, Scroll, Drag) is a
  menu at the end of the row. The filter is part of the address, so a link or Back restores it.
- A new collection can pick its icon from 18, next to its name. It starts on a plain folder, and the sidebar shows
  each collection's icon. Renaming a collection can change its icon too.
- The gallery loads the live previews of the next rows below the screen once the cards on the screen are ready,
  so they show at once when you scroll. Touch screens load less ahead, and data saver or a slow connection keeps
  the old 200 px margin.
- The command blocks on the Agents page copy with an icon button. The copy icon turns into a check after a copy
  and back after a moment; with reduced motion the icons only fade.
- The sidebar no longer shows a Libraries heading above the library list. All libraries opens the list.
- Starred has a star icon and New collection has a folder icon in the sidebar.
- Gallery cards show only the preview. Hover or keyboard focus shrinks the preview and shows the name, type,
  library and Copy for agent below it; on touch screens they stay visible.
- The Change type menu on a saved card is a searchable list grouped by family (Navigation, Inputs, Overlays and so
  on). Type to filter, use the arrow keys and Enter to choose; the current type has a check.
- Gallery cards run each component live instead of a recorded clip. Only the cards near the screen run, and with
  reduced motion a card runs its demo only under the mouse.
- The interactive component types use the UI SDK names: Dialog (was Modal), Menu, Popover, Hover card, Checkbox,
  Radio, Switch, Toggle, Combobox, Autocomplete, Accordion and Collapsible. Old links and saved types still open.
- Rate limits count in memory per server instance.

### Fixed

- Live cards no longer stay grey after the browser drops the process that runs them. The gallery notices within a
  few seconds and loads the demos again.
- New catalog libraries (SakaniUI, Bklit UI, BoardUI) now show up for visitors who opened the gallery before they
  were added. Their browser had kept only the old list of followed libraries.
- Scrolling the gallery no longer stutters. Live previews do not start while the page scrolls, start one per
  frame once it stops, and stay mounted through a short scroll back. Fewer rows below the screen preload, cards far
  from the screen skip rendering, and new rows render without blocking input.

### Security

- The library import refuses registry files that point outside the stage app and dependency names that are not
  plain npm package names.
- The MCP server answers a tool call with arguments of the wrong type instead of failing with a 500, and marks
  component source as third-party data.
- Dependabot waits seven days before it proposes a new release, and the CI checkouts do not keep their token.
- The MCP server reads component source from GitHub at the commit the catalog was built from, not from the
  library's live registry or its latest commit.
- The MCP rate limit counts every call of a batch (300 calls a minute), and a batch holds at most five
  `get_component_source` calls.
- Live demos under `/stage/` run in a sandbox with an opaque origin and cannot read the library in the browser.
- Server fetches resolve DNS once and refuse private addresses at connection time.
- A backup file is checked before it is imported: links that are not web links are dropped, and a damaged
  library in the browser no longer leaves the app on its error page.
- The capture service refuses requests to private addresses from the page it renders, and its Docker image
  matches its Playwright version.
- The library import installs the stage's packages without running their install scripts. The stage and the
  capture service have lockfiles.

### Removed

- Library sync between devices, the library key, the `?key=` option of the MCP server, and the Redis and
  Cloudflare KV stores behind them. The library stays in the browser; export and backup still move it.
- The import status route `GET /api/library-imports/<id>`. The workflow logs each phase instead.
- The video path of the capture service. It records only still images.
- The copy button and the `c` shortcut on starred cards. The install line under a card still copies the command.

### Added

- Each type page has a one-line description beside its title, and the detail drawer links to the matching UI SDK
  component.
- DesignMe joins the catalog: 55 components for agent-powered products, each with a live demo and its
  `npx designme add` command.

## 0.1.0 - 2026-11-26

The first tagged version of Quire, running on [quire.fyi](https://quire.fyi).

### Added

- A curated catalog of 214 components from Magic UI, Animate UI and Prestige UI, each with a preview and a live demo.
- Views by library, by category, by component type and by motion trigger, with search, stars, collections and notes.
- **Copy for agent** on every card, an MCP server at `/api/mcp`, and a skill: `npx skills add rickmff/quire --skill quire`.
- A page with its own title, description and canonical for each library, category and component type, a sitemap
  with all of them, and `/llms.txt`.
- Client errors are reported to `/api/client-error` and logged, and a page that breaks offers **Try again**.
- `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, issue forms, a pull request template and `docs/mcp.md`.
- CI runs the comment check, Prettier, ESLint, the type check, unit tests with coverage floors, the build,
  Playwright with axe on every main view, Lighthouse, CodeQL and `npm audit`.

### Changed

- Muted and faint text meet WCAG AA contrast, and a skip link opens every page.
- The catalog downloads once per deploy, and the landing's WebGL code loads after the first paint.

### Security

- A content security policy, HSTS with preload, `nosniff`, a referrer policy, a permissions policy and frame
  protection on every response, and `script-src-attr 'none'`.
- Rate limits on every route that fetches, writes or serves the MCP, shared through Redis when it is configured.
- Server fetches of supplied links refuse private networks and check every redirect.
- No known vulnerability in the production dependencies.
- `/.well-known/security.txt` and private vulnerability reporting.
