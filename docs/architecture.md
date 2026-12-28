# How Quire works

The code has no comments (see [AGENTS.md](../AGENTS.md)). What the code cannot say by itself, such as why
something is done a certain way, which values must stay in step across files, and how the moving parts fit
together, lives here.

## Routes and views

The gallery lives in `app/app/layout.tsx`, above the pages, so moving between views keeps it mounted: no
reload and no second deal. `app/app/page.tsx` and `app/app/[...view]/page.tsx` render no markup of their own.
They set the metadata and, for a catalog view, a `CollectionPage` JSON-LD with its components.

`lib/pages.ts` lists every catalog view worth a search result: All libraries, each library, each library's
categories and each component type. Each one is prerendered with its own title, description and canonical, and
listed in the sitemap and in `/llms.txt`. The page list and the view URLs come from the same `viewPath`, and
`lib/pages.test.ts` checks that each path opens the same view in the app. Collections live in the browser, so
their pages render on demand with `noindex`.

The address is the source of truth. Picking a view pushes its path; back, forward or a link moves the view.

| Path | View | `view` value (`lib/view.ts`) |
| --- | --- | --- |
| `/app` | Starred | `"starred"` |
| `/app/all-libraries` | All libraries, one family at a time | `"libraries"` |
| `/app/all-libraries/<library>` | One library | `"site:<key>"` |
| `/app/types/<type>` | One component type across the library | `"type:<id>"` |
| `/app/collections/<id>` | A collection | the collection id |
| `/app/sites`, `/app/agents` | Sites, Agents | `"sites"`, `"agents"` |

The old `"library"` and `"all"` views open Starred. The old category paths
(`/app/all-libraries/<library>/<category>`) redirect in `next.config.ts`: a family slug becomes `?family=`, anything
else `?type=`. Curated components group by library id; links the user added group by the site they came from.

The filter above the gallery lives in the query string: `?family=input&type=button&interaction=hover`.
`lib/filters.ts` reads it, checks it against the items in view and writes it back; `useFilterRoute` follows the
address with `useSyncExternalStore`, so a link or Back restores a filter. Picking a view pushes its path with
no query, which clears the filter, also when the view is the one already open. Picking a library in the top
row is the exception: it keeps the family and type, so moving from one library to another stays on Buttons.

All libraries and each library always have a family selected and leave the default (`DEFAULT_FAMILY`, Effects)
out of the address. On wide screens the libraries are the top row (`Filters`, plain text in a UI SDK Segmented
Control) and the families and types are a UI SDK Tree in the sidebar (`TypeTree`). The tree is built from the
items in view, so a family or type the library has none of is not listed. It renders flat rows from
`visibleTreeRows` instead of nested groups, because a nested group puts the child rows inside the family's
treeitem and axe then reports that the family's name does not match its visible text. Below `md` the sidebar is
a single scrolling row, so the family and type chips stay under the library row there. A family or type with no
items in view falls back to the default, so a search or a stale link never leaves an empty grid. The library row
names the view and its count, so these views keep their `h1` for screen readers only and show no title row above
it. The other gallery views show the title row and only the interaction menu.

`/app?import=<url>` opens the import dialog for a whole site; the extension uses it. `/add?url=` is the
extension's save page and is kept out of search, as is `/api`. Both belong to adding by link, which is off
unless the build sets `NEXT_PUBLIC_QUIRE_USER_ADDS=1`; [user-adds.md](user-adds.md) lists every part of it.

## First load of /app

`lib/useIntro.ts` runs the entrance on every entry, from a refresh or from the landing:

```
wait ──dealt(ms)──▶ deal ──ms──▶ show ──900ms──▶ done
  │                                ▲
  ├──nothingToDeal or 1600ms───────┘   nothing to deal, or the catalog is slow
  └──reduced motion──▶ done
```

- `wait`: the chrome is hidden until the gallery has its cards and deals them.
- `deal`: the cards are in flight; the chrome waits for the last one to land.
- `show`: the sidebar and headers rise in.
- `done`: no entrance; later views mount as they are.

The phase is also the page's `data-intro` attribute (absent when done), which `app/globals.css` uses to hide
and raise the chrome. A phase moves only from the phase it expects, so a late timer or a second call does
nothing. Starred cards exist before the catalog arrives, so the deal waits until every card of the view is in.
`nothingToDeal` (a page that is not a gallery, or an empty one) and reduced motion are inputs read during
render, so the phase moves before the first paint instead of one frame later. Reduced motion is read with
`useSyncExternalStore` and is unknown (`null`) on the server, so the server always renders `wait`.

The catalog is fetched as `/api/catalog?v=<version>`. `next.config.ts` makes the version from a hash of
`lib/catalog/data.json` and the deployment id, and serves that URL as `immutable`, so a browser downloads the
180 KB once per deploy. `app/app/layout.tsx` preloads it, so the request starts with the page and not after
hydration. The bare `/api/catalog` stays uncached for scripts and agents.

`lib/deal.ts` deals the visible cards out of one pile, using transforms and opacity only, so the grid keeps its
final layout. The first frame of a new page is long (layout, images), so the pile is shown standing still
through it and the clocks start once it has painted.

## Landing to /app hand-off

"Start collecting" (`components/StartLink.tsx`) asks the WebGL hero (`components/Quire3D.tsx`) to settle its
sheets into one flat pile under a camera that rises to look straight down. When it has settled, the hero sends
the page where the pile is and how each sheet's foil sits. `lib/deal.ts` draws an HTML pile in the same frame,
and `/app/all-libraries` deals that pile instead of making its own. The two piles are drawn in exactly the same
place, so the landing's copy can go at once; a fade would show two piles. If the hero stalls (a background tab),
the link goes anyway. Without WebGL a pile lies down over the stage instead. With reduced motion, or a click
with a modifier key, it is a plain link.

The HTML pile imitates the shader, so these values are kept in step by hand:

| In `lib/deal.ts` | Must match |
| --- | --- |
| Foil palette `foilAt(h) = 0.8 + 0.2 cos(2π (h − [0, 1/3, 2/3]))`, the per-sheet hue offset `fi * 0.061`, the key light falloff `exp(−r² / 0.55)`, the wash-out at the pinwheel's centre (smoothstep to 0.6 units, to 0.95 grey) | `FRAG` in `components/quire3d/shader.ts` |
| Sheets of 2 by 1.5 world units | `HALF` in the shader |
| Where the stack is drawn | the resize code in `Quire3D.tsx` |
| Pile turn per sheet (`pileRot`) | `pileTurn` in `components/quire3d/scene.ts`, in radians |
| Seven sheets | `SHEETS` in the shader |

## The hero

`Quire3D` ray traces seven glass sheets in one fullscreen pass. Each sheet is a plane with a rounded-rect
footprint, so the intersection is analytic and the edges are antialiased from the SDF. Sheet `i` sits in slot
`(i + turn) mod N`: slots `0..N-2` are the stack and slot `N-1` is the sheet handed over. The turn is a spring,
so it can be dragged. The components on the sheets keep their state in JS, so the pointer can drive them.

Below 1.5 device pixels per CSS pixel the hero renders at twice the screen and lets the browser average it
down, because the sheet's text and edges are too coarse otherwise. When frames run slow it drops the
supersampling first, then resolution. The label atlas uses anisotropic filtering because the text is seen at a
slant.

Files stay under 400 lines (`max-lines` in `eslint.config.mjs`). `components/Quire3D.tsx` is the one exception:
its render loop, pointer handlers and springs share about forty values inside one effect, so splitting it would
pass them around as arguments. Its constants and pure helpers live in `components/quire3d/scene.ts`, the shaders
in `components/quire3d/shader.ts`. `components/Hero3D.tsx` loads it with `next/dynamic` after the first paint, so
the landing's text does not wait for the WebGL code.
`e2e/quality.spec.ts` turns WebGL 2 off, so axe checks the flat fallback: in CI the hero runs on a software GPU
and starves the page of time.

## Gallery cards

A card runs its component live, in an iframe from the stage build, as soon as the mouse means it. Only one card
runs live at a time. `useCardLive` in `components/gallery/useCardLive.ts`, one controller object per card:

```
off ──start──▶ loading ──ready──▶ shown
 ▲                │                 │
 └────── end ─────┘    end ──▶ (grace, 250 ms) ──▶ off
```

Rest and dwell timers arm a start (one after the mouse stops, one after 300 ms on the card); grace delays the
end of a shown demo. A start or an end clears all three; a move clears rest and grace only, so dwell keeps
counting. The enter and leave events are the page's own, not React's: the variants menu is a portal, outside the
card in the DOM but inside it in React, and leaving the card for the menu must count as leaving.

The variants menu on a live preview opens in a ring around its gear:

```
closed ──open──▶ open (grown: false) ──next frame──▶ open (grown: true)
  ▲                   │  ▲                                 │
  └──── close ────────┘  └── pick a choice or go back ─────┘
```

`lib/ring.ts` lays the ring out from the labels' real widths. Each pill hangs off the ring by its inner edge, so
a long label only grows away from the centre and keeps its full text. The radius is the smallest at which no two
pills touch; when even the largest radius is too crowded, the pills stack down the ring's two sides, one row
each.

Starring a card moves it to the top with a FLIP animation. Cards have no recorded clips: each card runs its
component live in a stage frame. Three shared `IntersectionObservers` in `components/gallery/hooks.ts` watch each
card: one for the screen, one for the zone ahead of it, which reaches 200 px above the screen and half a screen
height below it (a quarter on touch screens, and only 200 px below when the browser asks to save data or the
connection is 2G or 3G), and one for a wider zone to keep, half a screen above and three quarters of a screen
below. The frame mounts when the card enters the zone ahead and does not unmount when it leaves the zone to keep: it
parks in a cache (`liveCache` in `components/gallery/liveQueue.ts`) that unmounts the frame parked longest ago once
more than `parkLimit()` frames are parked. While the page scrolls the cache lets twice the limit park and trims back
once the scroll settles, so tearing frames down adds no work to a scroll in progress. The limit is 32 on screens
with hover, 12 on touch screens or with 4 GB of memory or less, and 0 with data saver or 2 GB or less. A card that
scrolls back into the zone to keep leaves the cache with its frame still running, so scrolling back up shows the
live demo at once instead of loading it again. A card whose frame had not started when it left does not park.

A parked frame gets `display: none`. The parent cannot pause a sandboxed frame's scripts, but a hidden frame drops
out of layout. Without it, 32 parked frames made long scrolls slower than unmounting them; with it, long scrolls
measure within noise of unmounting, and a short scroll back is faster because fewer frames are built again. Each
parked frame costs about 10 MB.

At most three frames load at once (`components/gallery/liveQueue.ts`). Cards on the screen go first. A card ahead
of the screen starts only when no card on the screen waits or loads, and cards ahead never hold the last slot, so a
card that scrolls in always finds one. A waiting card that reaches the screen moves to the front. A slot frees when
the frame's document loads, when its demo is ready, or after 6 s. The frame's `load` event matters for cards ahead:
Chrome pauses rendering in sandboxed frames that are off the screen, so their demo only reports ready once it
scrolls in. The still image stays under the frame until the demo is ready.

Inserting an iframe is synchronous work on the main thread, so the queue starts no frame while the page scrolls:
`watchScrolling` holds it from the first `scroll` event until 150 ms pass without one. It then starts one frame per
animation frame, not three in one task. Measured on `/app/all-libraries` at 1440 x 900 with the CPU slowed four
times, scrolling went from about 15 fps, 26 frames mounted and 4 s of long tasks to about 44 fps, 15 frames and
0.5 s. Each card also has `content-visibility: auto`, with `contain-intrinsic-size` as a fallback, so the browser
skips style, layout and paint for cards far from the screen; the card's aspect ratio still sets its height, so
the grid does not move. The observers watch the card itself, which stays laid out, and not a child, which a
skipped card would hide. The grid adds 24 cards at a time, inside `startTransition`, so React renders them in
slices between input events.

A card is only its preview at rest. Its name, type, library and "Copy for agent" sit in the bottom 3.75 rem of the
same 16:10 box, at opacity 0; on hover, on keyboard focus inside the card (`:focus-visible`, so a mouse click does
not keep it open), and always on screens without hover, the preview's height shrinks by that much and they fade in.
The grid never moves, because the card's box does not change size. The live frame centres the demo's frame
vertically, so a shorter preview crops top and bottom evenly. The card has one child, so `lib/deal.ts` flies the
whole card and does not fade a label in after it.

With reduced motion, cards show the still and run the demo only under the mouse: when the mouse comes in slowly
(under 0.35 px/ms), slows down or stops on it, or stays on it for 300 ms. The still comes back 250 ms after the
mouse leaves, and one card runs a demo at a time.

## The gallery's state

```
localStorage "quire:v1" ◀──▶ lib/store.ts (external store) ──useLibrary──▶ App
                                                                 │
             useViewRoute (address ⇄ view)  useGalleryData (what each view shows)
                                                                 │
             useLibraryActions (star, add, import, collections, copy) ──update──▶ store
```

- The library is an external store read with `useSyncExternalStore`: the server and the hydration pass see an
  empty library and `ready` false, then the browser's copy. `update` applies the change, writes localStorage and
  notifies; a `storage` event from another tab reloads it. `writeLibrary` from the save page goes through
  the same store.
- The address is the source of truth for the view (see Routes); `useViewRoute` follows it during render.
- `components/App.tsx` reads `?import=` once the catalog has loaded, in an effect, because following a curated
  site or opening the dialog needs the catalog. It is the one place that sets state from an effect, and the
  ESLint rule is turned off on that line only.
- A collection's icon is one id from the fixed list in `lib/collectionIcons.ts`, never markup, so a backup cannot
  inject an SVG. The default, a plain folder, is not stored: a collection without `icon` (every collection saved
  before icons existed) shows the folder, and `cleanLibrary` drops an id it does not know. The sidebar picks the
  icon in the same row as the name, so that row commits only when focus leaves both the row and the icon popover.
- The library stores the followed catalog libraries in `sources` and, next to it, `seen`: the catalog libraries
  that existed when that choice was made. `lib/followed.ts` adds every catalog library missing from `seen`, so a
  library added to the catalog later shows up for visitors who already have a saved library. A library the
  visitor turned off stays off, because it is in `seen` and not in `sources`. Libraries saved before `seen`
  existed fall back to `sources`, so any library they never had comes in once. A library started from scratch
  follows only what the visitor picked and gets no new libraries.
- ESLint allows plain `<img>`: previews and favicons are files Quire serves itself or third-party images it does
  not resize, and the worker has no image optimizer.

## Taxonomy

`lib/types.ts` maps every component to a fixed set of types so that references from different sites line up.
Order matters: the first matching type wins, so specific types come before broad ones. The signals are read
strongest first: the component name, then the site's category, then the description. `lib/motion.ts` is the
second axis, what makes a component move (hover, scroll, ...), read from the name first and then the
description. The gallery offers four of these triggers as the Interaction filter (hover, click, scroll,
drag). The other five stay in the data and in the MCP search but not in the bar: they are guesses that repeat
a type (typing, loop, cursor) or match almost any widget (state, entrance).

The interactive types use the names of the UI SDK components (Dialog, Menu, Popover, Checkbox, Radio, Switch,
Toggle, Combobox, Autocomplete, Accordion, Collapsible, Hover card), one type per UI SDK component. UI SDK lists
its components flat, A to Z, each with one line on what it lets you do. Quire keeps its families on top,
because most of the catalog (buttons, backgrounds, text effects, sections) has no UI SDK counterpart. Each type
has a one-line `about`, shown beside the title of its gallery page, and the detail drawer links to the UI SDK page
of the first part `uiSdkParts` in `lib/engine.ts` finds. A type id that was renamed stays readable through `ALIAS` in `lib/types.ts`:
saved bookmarks, `/app/types/<old>` and the MCP `type` argument all resolve to the new id, and
`next.config.ts` redirects the old type page. `modal` became `dialog` this way.

## The MCP and the network

- `/api/mcp` is a Model Context Protocol server over Streamable HTTP, written without an SDK. It answers
  JSON-RPC with plain JSON responses (no SSE stream), which the spec allows. `GET` returns 405 so clients use
  POST only. Every tool is read-only. `quire_recommend` takes at most two references from one library.
- The server keeps no SDK because it is stateless and small, and because its limits (body size, batch size, source
  reads per batch) sit in the route, where an SDK transport would hide them. It follows the Anthropic `mcp-builder`
  and `build-mcp-server` skills instead: tool names carry the `quire_` prefix so they do not clash with other
  servers, Zod schemas in `lib/mcpTools.ts` produce both the JSON Schema in `tools/list` and the argument check,
  and the output schemas in `lib/mcpShapes.ts` describe `structuredContent`. A test checks every tool's result
  against its output schema.
- The tool names before the prefix stay callable as aliases (`legacy` in `lib/mcpTools.ts`) because prompts copied
  from the site and installed skills still use them. `tools/list` shows only the new names.
- It is dual-era: `initialize` serves the legacy versions, and a request with
  `io.modelcontextprotocol/protocolVersion` in `_meta` is served as `2026-07-28`, which has no handshake. Quire
  never had sessions, so both eras run the same code; only the result envelope differs (`_meta` server info).
- `lib/net.ts` fetches user-supplied URLs without reaching private network addresses, checking every redirect
  hop and capping the size. `QUIRE_SKIP_DNS_CHECK=1` turns the check off for sandboxes without DNS; never set
  it in production.
- The request itself goes through `pinnedFetch` in `lib/pinned.ts`, which is `node:https` with its own DNS
  lookup. The lookup refuses a private address at connection time, so a name cannot answer a public address to
  `safeUrl` and a private one to the request (DNS rebinding). Global `fetch` has no place for a lookup without
  the `undici` package, which is why this path does not use it.
- `quire_get_component_source` reads GitHub at the commit in the library's `rev` in `lib/catalog/data.json`, not at
  `HEAD` and not from the library's live registry. `scripts/build-catalog.ts` writes `rev` from the checkout it
  read, so agents get the code that was in the repository when the catalog was built and reviewed. A catalog
  entry with no `rev` falls back to the registry and `HEAD`.
- One MCP request is one unit of the `mcp` limit plus one for each further call in its batch, and a batch holds
  at most five `quire_get_component_source` calls, because each one makes up to six requests to GitHub. The route
  refuses a body over 256 KB from `Content-Length` first and stops reading at that size.
- `lib/capture.ts` is off unless both `QUIRE_CAPTURE_URL` and `QUIRE_CAPTURE_TOKEN` are set.

## Security

- Quire has no accounts, passwords, admin area, payments or file uploads. Visitors hold no credential. The library lives
  only in the browser's localStorage, and the server never stores it.
- `lib/security.ts` refuses writes that a browser marks as coming from another site (`Sec-Fetch-Site` or an
  `Origin` from another host). `POST /api/capture` uses it. Clients that send neither header, such as
  scripts, still work. `/api/mcp` stays open to every origin (`*`) because MCP
  clients call it from anywhere; it is read-only and uses no cookies.
- `lib/rateLimit.ts` counts in memory, one fixed window per route and client. Each function instance keeps
  its own count, so the limit is approximate. Quire keeps no database, so there is nothing to share the count.
- quire.fyi is proxied by Cloudflare in front of Vercel, so Vercel sees a Cloudflare address as the client.
  A Cloudflare Transform Rule adds the `x-quire-proxy` header with the value of `QUIRE_PROXY_SECRET`. Only
  requests that carry it have their `cf-connecting-ip` trusted; anyone else can forge that header by calling
  the Vercel URL directly. Without the secret, the client is `x-real-ip`, which Vercel sets.
- Refused requests (rate limit, cross-site) are logged as one JSON line with `kind: "security"`. Vercel runtime
  logs keep them (one hour on Hobby); filter on that field.
- `next.config.ts` sets the headers for every response, static files included, because Vercel applies them to
  `public/` too. `script-src` keeps `'unsafe-inline'` because Next.js inlines its bootstrap and its RSC payload
  in every prerendered page. `experimental.sri` only hashes the script files, not those inline scripts, and a
  nonce needs a fresh render per request, which would end the static pages and their CDN cache. The rest of the
  policy narrows what an injected script could do: `script-src-attr 'none'` blocks inline event handlers,
  `connect-src`, `form-action` and `base-uri` stay on `'self'`, and the only inline script Quire wrote, the
  service worker cleanup, is a file (`public/drop-sw.js`). `e2e/quality.spec.ts` fails on any CSP violation.
- HSTS carries `preload` with two years and every subdomain, which [hstspreload.org](https://hstspreload.org)
  asks for. Leaving the preload list takes months, so a subdomain that must serve plain HTTP cannot exist.
- `/.well-known/security.txt` points reporters to GitHub's private vulnerability reporting. Its `Expires` is a
  year after the build, so any deploy within a year keeps it valid.
- Live demos in `/stage/` are third-party code. Every response under `/stage/` carries a `sandbox` content
  security policy without `allow-same-origin`, so the demo runs in an opaque origin whether it is framed or
  opened directly: it cannot read the app's `localStorage` or cookies or call the API as the app. The `iframe`
  in `Preview.tsx` repeats the same sandbox. Two things follow. The demo's module scripts and fonts load with
  CORS, so `/stage/` sends `Access-Control-Allow-Origin: *`. And its `ready` message arrives with the origin
  `null`, so `Preview.tsx` accepts that origin and trusts the message only because it comes from its own frame.
- The library is data from outside the code: it comes from `localStorage`, which any script on the origin can
  write, and from a backup file the person picks. `cleanLibrary` in `lib/libraryShape.ts` runs on both. It
  drops a bookmark whose link is not `http` or `https` and repairs fields of the wrong type, so a crafted file
  cannot store a `javascript:` link or leave the app on its error page at every load.
- The capture service checks every request its browser makes, not only the first link, so a page cannot send
  the browser to a private address through a redirect, a frame or a script (`capture/server.mjs`). Its Docker
  image tag must match the `playwright` version in `capture/package.json`, or the browser does not start.
- `capture/server.mjs` compares its bearer token in constant time and warns when the token is shorter than 32
  characters.
- `.env.example` and `capture/.env.example` list every variable. Real `.env` files are ignored by Git.
- The import treats a library's registry as hostile input. `stage/install.mjs` writes registry files and caches
  only under the stage app and the cache folder (`inside` in `scripts/import/safe.ts`), and passes to `npm i`
  only plain registry package names (`npmPackage`), so a registry cannot write outside its folder or hand npm a
  flag, a URL or a Git spec. What it refuses is printed after the demo count. The
  packages are installed with `--ignore-scripts` (`stage/setup.sh`), so a dependency's `postinstall` does not
  run. The stage and the capture service have their own lockfiles, and the sandbox and the Docker image
  install with `npm ci`.
- The MCP never throws on arguments of the wrong type: text arguments that are not text count as empty, and a
  tool that fails answers `-32603`. `get_component_source` reads the library live, so its answer carries a
  `notice` that the files are data, and `initialize` says the same for every title and description.
- Dependabot waits seven days after a release before it proposes it (`cooldown`), which gives the registry time
  to pull a hijacked version. Security updates skip the wait. The CI checkouts do not keep the token
  (`persist-credentials: false`), so install scripts and the build cannot read it from `.git/config`.

## Reading component sites

`/api/import` tries the most structured source first: a shadcn `registry.json` (listed in the public shadcn
index, hosted on GitHub and referenced by the site, or at the conventional path on the site), then links on the
page under its path grouped by the headings above them, then `sitemap.xml`. Counters such as "Inputs (6)" are
dropped from headings, and "New releases" style headings that repeat items lose to the first real category.

`lib/source.ts` reads a component's source from the live shadcn registry item first (JSON with every file
inline), then from the files in the site's GitHub repo.

## Curated catalog sources

`scripts/catalog/sources.ts` lists the libraries. Each source has a kind:

| Kind | Where the component list comes from |
| --- | --- |
| `registry` | a shadcn `registry.json` in the site's GitHub repo |
| `mdx` | docs pages in the repo, one `.mdx` per component, title and description in front matter |
| `pages` | a docs folder in the repo, one page per component, name only |
| `manual` | `scripts/catalog/manual.json`, for sites with no public repo |

`build-catalog.ts` reads each repo with a blobless clone, so it needs no API token. Previews from the Quire
stage win over a library's own media; captures fill in where there is none. `dedupe.ts` keeps one card per
component when a library publishes copies (Animate UI ships styled and primitive versions for Radix, Base UI
and Headless UI).

## Importing a library

`npm run import -- <site> [--repo owner/name]` brings a shadcn-registry library into the catalog with the same
previews as the curated ones. It runs six steps, and `--from` and `--until` run part of them:

| Step | What it does | Stops when |
| --- | --- | --- |
| `discover` | Finds the library in the shadcn directory, its GitHub repo (from the site, or `--repo`), its license and its `registry.json`. Writes the source to `scripts/catalog/imported.json` and the stage settings to `stage/libs.json`. | The license is not MIT, Apache-2.0, BSD, ISC, 0BSD or Unlicense, or it adds the Commons Clause, non-commercial or no-redistribution terms. No registry lists components. |
| `catalog` | `build-catalog.ts <id>`. | |
| `stage` | `stage/setup.sh` and `stage/build.sh`. | The Vite build fails. |
| `record` | Serves the stage and runs `capture.mjs`, which records the still and the live frame. | |
| `publish` | `stage/publish.mjs`. | |
| `summary` | Writes `stage/out/<id>/summary.md`: counts and every component without a preview or with render errors. | |

The docs URL comes from the component pages in the repository. When they sit in more than one folder (Kokonut
UI keeps them by category, `docs/navigation/<name>`), the source gets `docsPages` and `build-catalog.ts` maps
each component to its own page; the template is only the fallback. `record` stops if the stage port already
answers, so a server left by an earlier run is never recorded by mistake.

The license check reads the file, not only `package.json`, because several libraries declare MIT there and add
the Commons Clause in the file. A refused library is not imported; ask its author or leave it out.

Some libraries keep only the component sources in GitHub and serve their `registry.json` from the site, often
next to Pro items behind a license key. Prestige UI is one. For these, save the site's `/r/registry.json` under
`scripts/catalog/registries/<id>.json` and pass `--registry` with that path. The import then reads the items from
that file and the sources from the repository, so the cloud and CI never need to reach the site. Items marked
`"access": "pro"` are dropped in `discover`, `build-catalog.ts` and `install.mjs`. When an item's `path` is not in
the repository (`registry/...`), the file is looked up at its `target` (`components/...`). `--docs` takes `{kind}`,
which becomes `blocks` for `registry:block` items and `components` for the rest. `--full-titles` builds the title
from the name when the registry gives a one-word title that only makes sense inside a group ("Pill" for
`navbar-pill`). Pass it last, after the site or scope. To refresh the snapshot, fetch the file again and rerun the
import.

The stage template accepts `forwardRef` and `memo` exports as the component to render, not only functions.
A library without demo items gets its demos from `stage/custom/<id>/<name>.tsx`, which win over registry demos.
Prestige UI ships no demos, so every component that needs data or a label has one there, with inline SVG images so
the capture makes no network requests.
uibrik ships no demos either. Its text effects take a `play` count that must be a number, and its shader
backgrounds fill their parent, so they render nothing on their own. `stage/custom/uibrik` gives each of them data, a
size, or a timer that bumps `play` so the demo shows the effect. The props come from each component's "Render it"
section at `https://uibrik.com/components/<name>.md`. Five components (email composer, event feed, open source, org
chart, testimonial carousel) load their default avatars from uibrik.com, which the cloud capture cannot reach.

DesignMe (designme.dev) is not a shadcn registry. Its site serves its own format (`/r/index.json` and
`/r/react/<name>.json`) for `npx designme add`, and the React sources sit in `packages/react/src` of
`bydesignme/designme-dev`, styled by plain CSS (`designme.css` plus one file per component) with no Tailwind and no
dependency but React. `scripts/import/designme-registry.ts <clone>` turns a clone of that repository into the
shadcn-shaped snapshot `scripts/catalog/registries/designme.json`: one `registry:ui` item per component in
`r/index.json` (only the 55 public ones, not every folder in `packages/react`) and one `<name>-demo` example per
component from `packages/react/src/examples`, each listing every file it imports, CSS included, at its full path in
the repository. The import then runs with `--registry` on that file, `--keep-paths` so the stage writes each file at
that path and the relative imports still meet, and `--install "npx designme add {name} --react"`, which becomes the
card's install command in place of the shadcn one. DesignMe picks dark or light from `prefers-color-scheme` or from
`data-theme` on `<html>`, so the stage sets `data-theme` next to the `dark` class. To refresh, clone the repository
again, rerun the script and rerun the import.

SakaniUI (sakaniui.com) is not a shadcn registry either. It ships as one npm package, `@sakaniui/react`, styled by
CSS modules and two global stylesheets, and its docs group several components on one page (Finance, Notifications,
the block pages). The cloud proxy blocks the site, so the page list was read in the person's browser and saved as
`scripts/catalog/registries/sakani-pages.json`: one entry per docs page with its title, description, the components
it shows and, where the type regex picks the wrong family, an explicit `type`. `scripts/import/sakani-registry.ts
<clone>` turns that list and a clone of `samzydd/Sakaniui` into `scripts/catalog/registries/sakani.json`: one item
per page, the source files of its components and every relative import they reach, the docs URL in `meta.docs`
(two block pages share a slug with a component page, so their names end in `-block`) and the type in `meta.type`.
`build-catalog.ts` uses `meta.docs` and `meta.type` when an item has them. Each demo in `stage/custom/sakani`
imports the published package, so `stage/libs.json` marks the library `published`: `install.mjs` then copies no
item files into the stage, and `pins` fixes the package version the previews were recorded with. Bump the pin and
rerun the import when the library changes. Only five flags (AU, GB, IN, JP, SG) have artwork; others draw a
placeholder.

Bklit UI (bklit.com) is a shadcn registry of charts, but its `registry.json` lists every building block (axes,
grid, tooltip, patterns) as a component, its file lists lag the sources, and each `-example` item ships its own
`components/charts/index.ts` barrel, so installing several examples in one stage app leaves only the last barrel.
`scripts/import/bklit-registry.ts <clone>` turns a clone of `bklit/bklit-ui` into
`scripts/catalog/registries/bklit.json`: a card for each component or block that has an `-example` (26), typed
`chart`, with blocks pointing at `/blocks` for docs; every other item becomes `registry:lib`, so it installs but
gets no card. Paths are rewritten to `packages/ui/...` so the catalog reads the web package and not the React
Native copy with the same file names. The per-example barrels are dropped, and one extra `charts` item installs the
library's full `src/charts/index.ts` plus the source files that no item lists; every example depends on it. The
upstream radar and choropleth examples no longer match the component props, and the live line example never
streams, so those three use demos in `stage/custom/bklit`. The registry names `@bklitui/ui` (in a comment) and
`topojson-specification` (a types-only package) as dependencies; `ignore` in `stage/libs.json` keeps them out of
`npm i`. Demos named `<name>-example` are found like `<name>-demo`. To refresh, clone the repository again, rerun
the script and rerun the import.

BoardUI (boardui.com) is not a shadcn registry. Its CLI (`npx boardui add`) reads from the site, which the cloud
proxy blocks, and the public repository `BoardUI/boardui` holds only the free tier as a Next.js app with every
source under `components/`, `utils/` and `styles/`. `scripts/import/boardui-registry.ts <clone>` reads the docs
index in `components/application/docs/components-index.ts` and keeps the free, shipped entries of the Base,
Blocks, Charts and Templates sections (59). Each becomes an item with the source file named after it (two are
mapped by hand: `sidebar` and `chat-starter`), every file it reaches through relative or `@/` imports, the docs
page in `meta.docs` and, where the type regex picks the wrong family, `meta.type`. Two `registry:lib` items carry
what every demo needs: `theme` (the three stylesheets and the direction provider) and `previews` (the repository's
own `component-previews-free.tsx` and everything it reaches). The script also writes one demo per item in
`stage/custom/boardui`, which renders that item's card preview from `FREE_COMPONENT_PREVIEWS` in a box the size of
the card on boardui.com, so the stage shows what the site shows. Composer Loader has no card preview; its demo is
written by hand. `stage/libs.json` pins the majors the repository uses, because `@tanstack/react-table` 9 drops
`useReactTable`. To refresh, clone the repository again, rerun the script and rerun the import.

Kumo (kumo-ui.com, Cloudflare) ships as the npm package `@cloudflare/kumo`, like SakaniUI. The cloud proxy blocks the
site, so `scripts/import/kumo-registry.ts <clone>` reads a clone of `cloudflare/kumo` instead. Each docs page in
`packages/kumo-docs-astro/src/pages/{components,blocks,charts}` becomes one item in
`scripts/catalog/registries/kumo.json`, with the page's title, description, the sources of its component (or block)
and the docs URL in `meta.docs`. The script also writes one demo per page in `stage/custom/kumo`: esbuild bundles the
first example on the page with its local helpers, keeps the packages external, imports the standalone stylesheet and
sets `data-mode`, which Kumo reads for dark mode. Pages left out: the Cloudflare logo, the Shiki code block (the stage
shims Shiki), the color tokens, the maps (they fetch GeoJSON) and the Artifacts block (a whole repository browser).
`pins` fixes the package version. To refresh, clone the repository again, rerun the script, then `npm run import --
--id kumo --from catalog`.

`stage/libs.json` holds what `install.mjs` needs per library: the repo, the folder of built registry items, the
source roots, and whether demos are named `<name>-demo` (`suffix`) or `demo-<name>` (`prefix`). When a built item
is missing, `install.mjs` builds it from the `registry.json` entry and the source files. Relative imports that no
item lists are fetched from the same source root.

Run locally, the import does not upload previews. Run `npm run previews:upload` after the pull request is
reviewed.

### The import agent on Vercel

`POST /api/library-imports` runs the same import on Vercel. It takes `{ "url": "https://site", "repo"?, "id"?,
"name"?, "docs"? }` and a bearer token equal to `QUIRE_ADMIN_TOKEN` (32 characters or more; without it the route
refuses everyone). It answers `202` with an `importId` and the workflow `runId`. Follow the run in the Vercel Workflows dashboard.
Each phase change is logged as one JSON line with `kind: "library-import"`. The end result is the pull request.

```mermaid
flowchart LR
  A[POST /api/library-imports] --> B[Workflow importLibrary]
  B --> C[Sandbox: setup]
  C --> D[discover] --> E[stage] --> F[record, 16 components per batch] --> G[publish]
  G --> H[Blob: previews/id/]
  G --> I[GitHub: branch import/id and pull request]
```

- `workflows/import-library/` holds the workflow (`index.ts`) and its steps (`steps.ts`). The workflow only
  orders steps; every step that touches the network or the sandbox lives in `steps.ts`.
- One named, persistent Vercel Sandbox per import holds the checkout. Each phase runs as a detached command that
  writes its log and exit code to `~/import-logs/`. The workflow sleeps 30 seconds between polls, so no function
  waits on a long command, and stops the sandbox after each phase so the next one starts a fresh 45-minute
  session (the Hobby limit) from the saved filesystem. A phase that runs past 44 minutes fails.
- Recording goes in batches of 16 components (`--only`), because a full library does not fit in one session.
- The sandbox gets no secrets: it installs and runs the library's code. Uploading to Blob and calling GitHub
  happen in steps, in the function, with `BLOB_READ_WRITE_TOKEN` and `QUIRE_GITHUB_TOKEN` (a fine-grained token
  with Contents and Pull requests write on the repository).
- Previews go to Blob before review, under the library's own folder, so the pull request's preview deployment
  shows the new cards. Nothing reaches `main` until the pull request is merged.
- A license refusal ends the run as `refused`; any other failure as `failed`, with the end of the phase log. The
  sandbox is deleted in both cases.


## Config notes

- Quire deploys to Vercel from Git with no `vercel.json`: the framework preset and project settings are enough.
  Every pull request gets a preview deployment.
- Quire is dark only. `app/globals.css` holds one set of colour tokens, the hero shader and the landing deal
  have no light branch, and the stage records one image and one live demo per component, all in
  the dark theme (`theme=dark`). The stage's own libraries still carry their light CSS, because the demos
  are theirs.
- Recorded previews (`public/previews/`) live in Vercel Blob, not in Git. `npm run previews:upload` sends the
  files whose size changed. `next.config.ts` rewrites `/previews/*` to `QUIRE_PREVIEWS_URL` only as a
  fallback, so a local file still wins in development and URLs in `lib/catalog/stage.json` stay relative, which
  keeps the CSP at `'self'`.
- `@vercel/analytics` and `@vercel/speed-insights` load from `/_vercel/`, on the same origin, so the CSP needs no
  extra host. They do nothing outside Vercel.
- CI uses Node 24, the Vercel default.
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

- `components/ui/select.tsx` and `components/ui/tooltip.tsx` start from [shadcn/ui](https://ui.shadcn.com)
  (MIT), restyled with Quire's tokens.
- The button styles in `app/globals.css` (`.btn`, primary, secondary, ghost) are modeled on Clerk's buttons.
