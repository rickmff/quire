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

`lib/useIntro.ts` runs the entrance on the first entry of a browser session, from a refresh or from the landing:

```
wait ──dealt(ms)──▶ deal ──ms──▶ show ──900ms──▶ done
  │                                ▲
  ├──nothingToDeal or 1600ms───────┘   nothing to deal, or the catalog is slow
  └──reduced motion, or seen this session──▶ done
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

Once the phase reaches `done`, `sessionStorage` keeps `quire-intro-seen`, and later
entries in the same tab start at `done`. The entrance holds the stills back: with the catalog and the images in,
the largest paint came at about 3.1 s with the entrance and 1.55 s without it (`/app/all-libraries`, 1440 x 900,
CPU slowed four times, 40 ms RTT, 20 Mbps, median of three).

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

At most three frames load at once (`components/gallery/liveQueue.ts`). The card under the pointer, or with focus
inside it, goes before every other card and may take a fourth slot, so the card the person looks at never waits
behind the rest of the screen. Then cards on the screen go first. A card ahead of the screen starts only when no
card on the screen waits or loads, and cards ahead never hold the last slot, so a card that scrolls in always
finds one. A waiting card that reaches the screen moves to the front. A slot frees when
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

The stills of the first six cards (the first three of the first section) load eagerly with `fetchpriority="high"`;
the rest stay `loading="lazy"`. They arrived about 400 ms sooner than when every still was lazy.

A card is only its preview at rest. Its name, type, library and "Copy for agent" sit in the bottom 3.75 rem of the
same 16:10 box, at opacity 0; on hover, on keyboard focus inside the card (`:focus-visible`, so a mouse click does
not keep it open), and always on screens without hover, the preview's height shrinks by that much and they fade in.
The grid never moves, because the card's box does not change size. The live frame centres the demo's frame
vertically, so a shorter preview crops top and bottom evenly. The card has one child, so `lib/deal.ts` flies the
whole card and does not fade a label in after it.

With reduced motion, cards show the still and run the demo only under the mouse: when the mouse comes in slowly
(under 0.35 px/ms), slows down or stops on it, or stays on it for 300 ms. The still comes back 250 ms after the
mouse leaves, and one card runs a demo at a time.

Every stage frame of a tab runs in one renderer process: the stage origin's own, or the opaque sandbox one when the
stage shares the app's origin. When that process dies (Chrome kills it when memory runs short, or it crashes), every
live card turns into Chrome's grey crashed-frame box at once, and the parent gets no event for it. So
`components/gallery/stagePulse.ts` keeps one hidden frame of `public/stage/pulse.html` in the same process, with
the same origin and sandbox, and pings it every 1.5 s. The page only answers. Once it has answered, 6 s of silence
while the tab is visible counts as a dead process: the pulse bumps a run number, opens a new pulse frame, and every
card gives up its slot and queues again, so the frames come back through the usual three-at-a-time queue in a new
process. Time with the tab hidden does not count, because timers are slowed there, and a page that never answered
(an older deploy without `pulse.html`) never triggers a restart. A second restart waits at least 30 s, so a demo
that kills the process each time it loads cannot reload the grid in a loop. Killing the stage process in a local
build turned 18 cards grey, and all 18 ran again about 10 s later, with the stage on its own origin and without it.

### Frame pool (off by default)

`NEXT_PUBLIC_QUIRE_FRAME_POOL=1` turns on a pool of stage frames (`components/gallery/framePool.ts`). Without it the
gallery behaves as described above.

- `LiveFrame` creates its iframe itself, not through React, so it can hand the element on. On unmount, a frame
  whose demo was ready moves (`moveBefore`) into a hidden holder, gets `{ source: "quire-pool", c: "" }` and empties
  its root. The next card of the same library, theme and card mode, in the same stage run, takes it, moves it into
  its own box and posts `{ c, v, p }`. The stage unmounts its React root, loads that demo's chunk and mounts a new
  root, then reports `ready` as a fresh frame does. No document is created.
- A frame joins the pool only after its stage posted `pool`. The stage entries are `immutable` for a year, so a
  browser may hold an entry from before this change; such a frame never says `pool` and is removed as before. A
  stage that cannot find the demo posts `missing`, and the card falls back to a fresh frame.
- With the pool on, the parking cache keeps at most 8 frames, and the pool at most 12 (oldest removed first). Frames
  of an older stage run (`useStageRun`) are removed on the next take. Browsers without `moveBefore` (Safari) never
  pool.
- The stage entries already built were patched in place by `stage/pool-patch.mjs` (it finds the minified names
  with patterns and fails when a pattern matches more or less than once); `stage/template/src/main.tsx` has the
  same code, so a rebuild keeps it. `lib/stagePool.test.ts` checks every entry.

Measured on `/app/all-libraries` (1440 x 900, CPU slowed four times, stage on its own origin, 14 steps of 900 px
with 1.8 s between them, three runs each, main against the pool): frames created 122 to 75, most frames alive at
once 57 to 43, time from a card entering the screen to its demo ready (median) 1.0 s to 0.78 s and (75th
percentile) 1.74 s to 1.33 s. Scrolling six steps back up, main shows about 46 cards live at once from its 32 parked
frames and reloads 17; the pool shows 15 at once and swaps 48 in, at 0.5 s median. A library page with fewer cards
than the parking limit never evicts a frame, so the pool changes nothing there.

### When the grid changes

A star, a filter, a search key and a library switch each change the grid while live frames run in it. What keeps
them quick:

- Saved cards come first, so a star moves cards. React moves a keyed card with `insertBefore`, and moving an
  iframe reloads it: every live demo before the starred card started again. `keepFrames`
  (`components/gallery/keepFrames.ts`) is the grid's `ref`. It sends a move of a card that is already in the grid
  through `Element.moveBefore()`, which keeps the frame running (Chrome and Edge 133+, Firefox 144+; Safari keeps
  the old reload).
- Tearing a frame down costs about 2 ms of main thread with the CPU slowed four times, so a filter that drops 15
  frames paid 30 ms in the click. `keepFrames` moves a removed card that holds a frame into a hidden `div` and
  removes it in `requestIdleCallback`.
- Chrome's scroll anchoring follows the moved card, which threw the page back to the top. The star's layout effect
  puts the scroll back, then runs the FLIP. It reads every card's rect before it writes any style, and animates only
  cards on the screen before or after the move.
- The grid keeps the cards it has loaded until the view, the search or the filter changes. Before, a star reset it
  to 24 cards.
- The filter (in `Gallery`) and the search words (in `App`) go through `useDeferredValue`. The click or key paints
  the sidebar, the filter bar and the field first, and the grid follows in a render React can interrupt. A star
  and a view change stay urgent: the star's icon is the answer to the click, and a view must not show its title
  over another view's cards.
- The deferred filter holds only while the list stays the same. `Gallery` numbers the list by its view, search and
  facets, and uses the new filter at once when that number changes. The catalog arrives after the first render, and
  its facets turn the empty filter into the default family. With the old filter deferred, a library page painted
  every family's cards for a frame and then dropped most of them: a layout shift of 0.17 on
  `/app/all-libraries/magicui` in Lighthouse. An end-to-end test checks that a library page inserts only cards of
  its filter while it loads.
- A star makes new item objects, so `useGalleryData` rebuilds `facets` (each item's type and triggers) and
  `libraryOptions` from a sorted text key. The filter bar and the type tree get the same arrays when a star
  changes nothing they show. Cards are `memo` and take callbacks that receive the item, so a star renders only the
  saved cards again. Search text and page keys are cached per item and per URL.
- `reactCompiler: true` (`babel-plugin-react-compiler`) memoizes the components and hooks. That is what lets the
  urgent render of a deferred change skip the grid. It adds about 17 KB of JavaScript to `/app`. The first card still
  showed sooner: 1325 ms against 1412 ms on main, median of six loads with the CPU slowed four times.
- The sidebar ruler grows `[data-tick]` with `transform: scaleX()`, not `width` and `margin-left`, and its pointer
  handler reads every row before it writes `--grow`. Before, each move forced one layout per row.
- `lib/media.ts` keeps one `MediaQueryList` per query. `useMedia` called `matchMedia` on every snapshot read, once
  per card per render. The lists are kept per `window.matchMedia`, so a test that stubs it gets new lists.

Measured on `/app/all-libraries` at 1440 x 900, CPU slowed four times, stage requests blocked, main and this build
alternating over four rounds (median time from the input to the next frame, then the Event Timing duration):

| Input | Main | Now |
| --- | --- | --- |
| Star | 396 ms (336) | 190 ms (208) |
| Family filter | 255 ms (256) | 140 ms (128) |
| Library switch | 222 ms (224) | 190 ms (184) |
| Search key | 163 ms (120) | 63 ms (40) |

Moving the pointer over the sidebar for 2 s took about 410 ms of script before and 110 ms now.

The browser state stays without Effect. Measured with esbuild, which gives a lower bound: the store as it is is
6.3 KB gzip; with Effect and `KeyValueStore` 16.8 KB, with `Schema` 30.8 KB. Parse and run with the CPU slowed four
times took 10.4, 16.6 and 24 ms. The store is a `useSyncExternalStore` over one `localStorage` key, so Effect would
add that cost to every visit and take nothing away.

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

## Effect on the server

Quire's server code moves to [Effect](https://effect.website) 4 one step at a time. Code that has moved follows
these rules; the MCP protocol handler (`lib/mcp.ts`) has not, and its route still calls it as a plain function until
its step. Functions with no I/O and no state stay plain functions (`isCrossSite`, `clientAddress`, `lib/engine.ts`),
because a service would only add a lookup in front of them. Code that runs in the browser, such as `lib/deal.ts`,
stays plain because Effect stays out of the browser. Data that comes from outside Quire is already
checked with Effect Schema (see [Schema at the boundaries](#schema-at-the-boundaries)).

- Behaviour lives in services: a `Context.Service` class with a static `layer`. A service gets what it needs from
  other services (`yield* ServerConfig`, `yield* HttpClient.HttpClient`), never from `process.env` or the global
  `fetch`, so a test swaps a dependency by giving another layer.
- `lib/effect/serverConfig.ts` is the one place that reads the server's environment. `ServerConfig.read(env)` turns
  it into the service, `ServerConfig.layer` reads `process.env` when the layer is built, and a test gives its own
  values with `ServerConfig.fromEnv(env)`. An empty value counts as absent, secrets come out `Redacted`, and no
  variable can make the layer fail, so a bad value never takes every route down. It does not use Effect's `Config`:
  `Config` loads `ConfigProvider`, which has the cost described under the logger below, and decoding through
  `Config` made the first build of the server layers about 2.6 ms slower. `NEXT_PUBLIC_*` flags stay in `lib/features.ts`, because Next.js inlines
  them at build time; a layer that depends on one takes it as an argument (`Capture.layerFor(userAdds)`), and its
  `layer` passes the built value.
- `lib/effect/runtime.ts` holds the core: `ServerLayer` (`ServerConfig`, `Net` with its `Transport` and
  `RateLimit`), one `Layer.MemoMap` that every runtime shares, and `routeRunner`. Next.js bundles each route on its own,
  and a route loads all the code its runtime's layer names, so each kind of route runs on the smallest runtime
  that has the services it uses: `runRoute` (the core) for `/api/library-imports`, `/api/client-error`,
  `/api/meta` and `/api/import`;
  `runCaptureRoute` in `lib/capture.ts` adds `Capture` and `FetchHttpClient` for `/api/status` and
  `/api/capture`; `runSourceRoute` in `lib/source.ts` adds `Source`, which needs the catalog, for `/api/source`;
  `githubRuntime` in `lib/github.ts` adds `GitHub` and `FetchHttpClient` for the import workflow's steps.
  `/api/mcp` runs on no runtime and loads no Effect code (see [The MCP and the network](#the-mcp-and-the-network)).
  A server process builds a layer that several
  runtimes name once, through the shared memo map, so every route on a runtime counts against the same `RateLimit`.
  A new service
  joins the runtime of the routes that use it, and the core only when every route needs it.
- A route handler stays a plain `export async function`, because Next.js reads it, and runs its body with
  `runRoute(name, effect)`. `runRoute` turns any failure or defect the body did not handle into a logged
  `500 {"error":"internal"}`. It adds no tracing span: with no exporter configured, a span per request only costs
  time. Expected failures are typed errors
  (`Schema.TaggedError`) that the route turns into its own status first, as `/api/capture` does with a 502.
- Server code logs with `logWarning` and `logError` from `lib/effect/log.ts`. Each entry is one JSON line,
  `{"message":...,"level":"WARN","timestamp":...,"annotations":{...}}`, written through Effect's `Console`:
  warnings with `console.warn` and errors with `console.error`, so Vercel shows their level. `lib/logLine.ts`
  builds the line, so code that runs without Effect, such as the `/api/mcp` limiter, writes the same one. It does not use
  `effect/Logger`. `effect/Logger` and `effect/ConfigProvider` import `FileSystem` (for their file logger and file
  provider), and `FileSystem` brings Stream, Channel, Sink, Queue and PubSub. Turbopack keeps a module whole
  (`turbopackModuleFragments`, which would split it, is still in development), so every route evaluated that code
  on its first request. Without them, measured on 2026-12-29 with `next start`, the first request a new instance
  serves on `/api/client-error` went from about 40 to 31 ms, and the source and meta routes load about 92 KB less.
- Read a service with `yield* Service` inside `Effect.gen`, not `Service.use(...)`: ESLint's React hooks rule
  reads any `.use` call as a hook.
- Tests use `@effect/vitest`. `it.effect` swaps in a `TestConsole` and a `TestClock`, so a test reads logs with
  `TestConsole`, not a spy on `console`, and moves time for caches, time limits and rate limit windows with `TestClock.adjust`. A fake
  `HttpClient` is a layer made with `HttpClient.make`, and a fake `Transport` one made with `Transport.of`.
- `bun run check:effect` runs the Effect language service diagnostics (floating effects, missing services or
  errors, Effect 3 APIs) over the project, and CI runs it after the type check. Editors get the same diagnostics
  through the plugin in `tsconfig.json` when they use the workspace TypeScript.
- Cost, measured on 2026-12-29 against `main` with `next start`: a warm request is as fast as before (within
  noise), and the browser bundle is byte for byte the same, because Effect is server only. The first request a new
  server instance serves takes about 30 ms longer, because Turbopack loads about 390 KB of Effect code (Schema and
  `effect/http` pull in most of it) as some 170 modules. Dropping `effect/Logger` and `ConfigProvider` (above)
  took about 9 ms of that back. Keep Effect out of client code unless a measurement shows
  it pays for itself.
- `effect/http` is marked unstable in Effect 4, so its API may change in a minor release. `effect` and
  `@effect/vitest` are pinned to one exact version and move together.

## Schema at the boundaries

Effect Schema checks data where it enters Quire from outside Quire's control, and nowhere else:

- MCP tool arguments. The input schemas in `lib/mcpSchemas.ts` produce the JSON Schema in `tools/list`, and
  `/api/mcp` checks every `tools/call` against that JSON Schema (see below).
- The JSON of a library's shadcn registry (`lib/catalog/registry.ts`), which `/api/import` and
  `quire_get_component_source` read.
- The generated catalog (`lib/catalog/schema.ts`).

Code behind those checks uses the types the schemas give (`typeof X.Type`) and does not check again.

- The catalog is checked when it is built and in the tests, not when the server starts. `scripts/build-catalog.ts`
  decodes the JSON it is about to write, with unknown properties as errors, and `lib/catalog/schema.test.ts` decodes
  the committed `data.json` the same way. Decoding 600 components takes about 13 ms, which every new server instance
  would pay for a file that cannot change after the build. The catalog types are `Types.DeepMutable` of the schema,
  because the gallery sorts and copies them in place.
- Registry JSON is written by third parties and is often loose. A field with the wrong shape reads as absent
  (`loose` in `lib/catalog/registry.ts`), and `decodeRegistry` drops an item that does not decode instead of
  refusing the whole registry.
- The browser gets no Effect code. Client files import the catalog types with `import type`, so no schema value
  reaches a client bundle, and `bun run check:bundle` fails when a file under `.next/static` holds Effect code (it
  looks for Effect's `~effect/` marker). CI runs it after the build. For the same reason, the shape checks that run
  in the browser, such as `lib/libraryShape.ts`, stay hand-written.
- The JSON Schema in `tools/list` is built from the Effect schemas by `bun run mcp:tools`, which writes
  `lib/mcpToolList.json`, and the route serves that file. A test fails when the file differs from what the schemas
  give, so a change to a tool's name, text or schema needs `bun run mcp:tools`. Another test pins the limits and
  defaults that agents see. These choices keep that JSON Schema plain and exact:
  - Limits sit on the raw string and the trim comes after them (`text()` in `lib/mcpSchemas.ts`), because JSON Schema
    describes the value before decoding. The decoded side checks the minimum again after the trim.
  - Effect publishes `isMinLength(n)` as `minLength: ceil(n / 2)`, because JavaScript counts UTF-16 units and JSON
    Schema counts characters. The two differ only for characters such as emoji, so a `toJsonSchema` override
    publishes `n`.
  - A default uses `withDecodingDefaultKey` without `optionalKey`, so the decoded value is never `undefined`.
  - Numbers in the output schemas are `Schema.Finite`. `Schema.Number` also accepts `NaN` and `Infinity` and
    publishes them as strings.
  - A tool without arguments takes `Schema.Record(Schema.String, Schema.Unknown)`, published as
    `{"type":"object","properties":{}}`. An empty `Schema.Struct({})` publishes `{"not":{"type":"null"}}`, which
    clients do not read as an object.
- `/api/mcp` checks arguments without Effect. `lib/mcpArgs.ts` reads the part of JSON Schema the tools use
  (objects with required keys and defaults, strings with lengths or an `enum`, integers with bounds, arrays with an
  item count) and trims every string that is not an `enum`, as `text()` does. A test runs it and the Effect
  decoder on some 450 arguments, valid and not, and requires the same answer and the same decoded value, so a
  schema the checker cannot read, or a rule it reads differently, fails there. Its error messages are its own
  (`brief: Missing key`), not Effect's.
- Why: loading Effect and the tool schemas was about 20 of the 45 ms of the first MCP call a new instance served.
  Measured on 2026-12-29 with 8 fresh `next start` runs each, a route that loads only the catalog answers its first
  request in about 13 ms, and one that loads the MCP tools in about 32 ms. Without Effect on its path, the first
  MCP call went from 45 to 18 ms, the first `tools/list` from 9.3 to 4.0 ms, and the route loads 290 KB less.
  `bun run check:bundle` fails when a file `/api/mcp` loads on its first request holds Effect code. The output
  schemas in `lib/mcpShapes.ts` stay Effect schemas: they only feed `tools/list` and the tests, and the code that
  builds results (`lib/mcpCards.ts`, `lib/mcpTools.ts`) imports their types with `import type`.
- `/api/source` and `/api/import` load Effect, which is small next to the GitHub and registry requests they make.

## The MCP and the network

- `/api/mcp` is a Model Context Protocol server over Streamable HTTP, written without an SDK. It answers
  JSON-RPC with plain JSON responses (no SSE stream), which the spec allows. `GET` returns 405 so clients use
  POST only. Every tool is read-only. `quire_recommend` takes at most two references from one library.
- The server keeps no SDK because it is stateless and small, and because its limits (body size, batch size, source
  reads per batch) sit in the route, where an SDK transport would hide them. It follows the Anthropic `mcp-builder`
  and `build-mcp-server` skills instead: tool names carry the `quire_` prefix so they do not clash with other
  servers, Effect schemas in `lib/mcpSchemas.ts` produce the JSON Schema in `tools/list`, which also drives the
  argument check, and the output schemas in `lib/mcpShapes.ts` describe `structuredContent`. A test checks every
  tool's result against its output schema.
- It also keeps no Effect server. Measured on 2026-12-29 with 8 fresh `next start` runs each, Effect's own MCP
  server (`McpServer.layerHttpRequestScoped` from `effect/ai`, with the same tools) answered the first call a new
  instance served in 107 ms against 46 ms, a warm search in 3.4 ms against 2.5 ms, and loaded 375 KB more. In Effect
  4.2.2 it serves `2026-07-28` without sessions but the older versions only with sessions, which live in one
  instance's memory, so on Vercel a client on an older version would lose its session to the next instance. The
  same holds for the other routes: `/api/client-error` served through `HttpApi` and `HttpRouter.toWebHandler`
  answered its first request in 51 ms against 32 ms and a warm one in 1.33 ms against 1.15 ms, so the routes stay
  plain Next.js handlers.
- The tool names before the prefix stay callable as aliases (`legacy` in `lib/mcpTools.ts`) because prompts copied
  from the site and installed skills still use them. `tools/list` shows only the new names.
- It is dual-era: `initialize` serves the legacy versions, and a request with
  `io.modelcontextprotocol/protocolVersion` in `_meta` is served as `2026-07-28`, which has no handshake. Quire
  never had sessions, so both eras run the same code; only the result envelope differs (`_meta` server info).
- `lib/net.ts` is the `Net` service. `safeUrl` checks a link a person supplied: http or https, no credentials, no
  localhost, and every address its name resolves to is public. `fetchText` fetches a page: it checks the shape of
  every redirect hop again (a private IP literal stops it), caps the size and gives each hop a time limit with
  `Effect.timeoutOrElse`. The limit interrupts the request, and `Effect.tryPromise` passes the interruption to the
  socket through an `AbortSignal`. Failures are typed: `UnsafeUrl`, and `FetchFailed` with a `reason` (unsafe,
  network, timeout, status, redirect or body).
- `Transport` is the one part that touches the network: `resolve` (DNS) and `send` (one request through
  `pinnedFetch` in `lib/pinned.ts`). `pinnedFetch` is `node:https` with its own DNS lookup, which refuses a private
  address when the connection is made, so a name cannot answer a public address to a check and a private one to
  the request (DNS rebinding). That is why `fetchText` does not look a host name up itself: each request resolves
  the name once, where it counts. Global `fetch` has no place for a lookup without the `undici` package, which is
  why this path does not use it. Tests give `Net` a fake `Transport`, so they need no DNS or network.
- `QUIRE_SKIP_DNS_CHECK=1`, read by `ServerConfig`, turns the address checks off for sandboxes without DNS; never
  set it in production.
- `quire_get_component_source` reads GitHub at the commit in the library's `rev` in `lib/catalog/data.json`, not at
  `HEAD` and not from the library's live registry. `scripts/build-catalog.ts` writes `rev` from the checkout it
  read, so agents get the code that was in the repository when the catalog was built and reviewed. A catalog
  entry with no `rev` falls back to the registry and `HEAD`.
- One MCP request is one unit of the `mcp` limit plus one for each further call in its batch, and a batch holds
  at most five `quire_get_component_source` calls, because each one makes up to six requests to GitHub.
- `quire_get_component_source` loads `lib/source.ts` (the `Source` service, its runtime and the network code) with
  a dynamic `import()` on its first call. The other tools never need it. With a static import, the first MCP call
  on a new server instance took about 6 ms longer than on `main` (52 ms against 47 ms, median of 8 runs with `next
  start`); with the dynamic one it is within noise (51 ms against 50 ms). It is still the only way Effect reaches
  `/api/mcp`. The route refuses a body over 256 KB from `Content-Length` first and stops reading at that size.
- Search (`search` in `lib/catalog/index.ts`) keeps each component's lowercased title, name, tags and text after the
  first search that reaches it, and breaks ties in score by title with `compareTitles` instead of `localeCompare`.
  The first `localeCompare` loads ICU's collation data, about 5 ms on a new instance, and every call after it is
  slower than a plain comparison. `compareTitles` compares lowercased titles and puts a lowercase title before the
  same title in capitals, which is what `localeCompare` does for the catalog's titles; a test checks every pair of
  them. A title with accented letters could sort differently, and the test would say so. Measured on 2026-12-29
  with `next start`, a warm search went from 2.6 to 2.1 ms and the first MCP call from 44 to 40 ms.
- `lib/capture.ts` is off unless both `QUIRE_CAPTURE_URL` and `QUIRE_CAPTURE_TOKEN` are set.

## Security

- Quire has no accounts, passwords, admin area, payments or file uploads. Visitors hold no credential. The library lives
  only in the browser's localStorage, and the server never stores it.
- `lib/security.ts` refuses writes that a browser marks as coming from another site (`Sec-Fetch-Site` or an
  `Origin` from another host). `POST /api/capture` uses it. Clients that send neither header, such as
  scripts, still work. `/api/mcp` stays open to every origin (`*`) because MCP
  clients call it from anywhere; it is read-only and uses no cookies.
- The `RateLimit` service (`lib/rateLimit.ts`) counts in memory with the limiter in `lib/limiter.ts`, one fixed
  window per route and client, and reads the time from Effect's `Clock`. Each function instance keeps its own count, so the limit is approximate. Quire
  keeps no database, so there is nothing to share the count. A refused call fails with `RateLimited`, and the
  route's `orTooMany(headers)` turns that into a 429 with `Retry-After`. A check costs about 2 µs on a warm
  instance.
- `/api/mcp` checks its limit with `limitOutsideRuntime("mcp", CORS)` from `lib/limiter.ts`: the same counter,
  client address and log line, run without Effect, with a count of its own and the CORS headers on its 429. It
  reads `QUIRE_PROXY_SECRET` from `process.env` itself, because `ServerConfig` is an Effect service and the route
  loads no Effect. On the server runtime, the first call a new instance served took about 3 ms longer (building the
  layers, 2.1 ms, and the first fiber, 0.7 ms).
- quire.fyi is proxied by Cloudflare in front of Vercel, so Vercel sees a Cloudflare address as the client.
  A Cloudflare Transform Rule adds the `x-quire-proxy` header with the value of `QUIRE_PROXY_SECRET`. Only
  requests that carry it have their `cf-connecting-ip` trusted; anyone else can forge that header by calling
  the Vercel URL directly. Without the secret, the client is `x-real-ip`, which Vercel sets. `RateLimit` reads the
  secret from `ServerConfig` once, when its layer is built.
- Refused requests (rate limit, cross-site, a missing admin token) are logged with `suspicious` from
  `lib/effect/log.ts` (`suspiciousLine` from `lib/security.ts` outside the runtime): one JSON warning whose
  annotations hold `kind: "security"`, the reason, the route and the client, such as
  `{"message":"rate-limited","level":"WARN",...,"annotations":{"kind":"security","route":"mcp",...}}`. Vercel
  runtime logs keep them (one hour on Hobby); search for `"kind":"security"`.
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
- Live demos in `/stage/` are third-party code. On the app's own host, every response under `/stage/` carries a
  `sandbox` content security policy without `allow-same-origin`, so the demo runs in an opaque origin whether it
  is framed or opened directly: it cannot read the app's `localStorage` or cookies or call the API as the app.
  The `iframe` in `Preview.tsx` repeats the same sandbox. Two things follow. The demo's module scripts and fonts
  load with CORS, so `/stage/` sends `Access-Control-Allow-Origin: *`. And its `ready` message arrives with the
  origin `null`, so `Preview.tsx` accepts that origin and trusts the message only because it comes from its own
  frame.
- An opaque origin has a price: Chrome caches nothing a document in an opaque origin loads (its network
  partition key is one-off), so every frame downloaded its library's whole stage bundle again, about 140 KB per
  frame on `/app/all-libraries`, 2.1 MB for the first screen and the same again on every visit. With
  `NEXT_PUBLIC_STAGE_ORIGIN` set (`lib/stage.ts`), frames load the stage from that origin instead, with
  `allow-same-origin` in both sandboxes. The demo still cannot reach the app, because the stage origin is not the
  app's: the browser keeps its storage, its DOM and its process apart, and `stageFrame` never adds
  `allow-same-origin` when the stage origin is the app's own. On the stage host, `next.config.ts` sends the stage
  policy with `allow-same-origin`, `frame-ancestors` for `SITE_URL` only (and `localhost` when the stage origin
  itself is local), and `Origin-Agent-Cluster: ?1`, which asks Chrome for a process of the stage's own: a
  subdomain is the same site as the app, and without it Chrome would run every demo in the app's process. Every
  other path on the stage host redirects to `SITE_URL`, so the app never runs on the origin the demos share.
  `isCrossSite` already refuses `same-site` requests, and a cookie the app sets must stay host-only (no
  `Domain`), or the stage subdomain would see it. Measured on `/app/all-libraries` (1440 x 900, 40 ms RTT,
  20 Mbps): the first screen loads 0.73 MB of stage files instead of 2.1 MB, a visit back loads none instead of
  2.1 MB, three screens of scrolling load 0.34 MB instead of 3.7 MB, and every card on screen is live about a
  fifth sooner. Hashed stage files (`/stage/*/assets/*`) are `immutable` for a year on both hosts.
- The stage posts `ready` and `escape` to its parent with the target origin `*`, because on its own origin the
  parent's origin differs from its own; the messages carry nothing private. The eight built entries in
  `public/stage/*/assets/index-*.js` had `location.origin` in that call and were changed in place, one token
  each, instead of rebuilt: `stage/setup.sh` installs every library at its latest version, so a rebuild would
  change the demos themselves. A rebuild picks up the same change from `stage/template/src/main.tsx`.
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

`lib/source.ts` is the `Source` service. It reads a component's files from GitHub at the library's `rev`, or, for
an entry with no `rev`, from the live shadcn registry item first (JSON with every file inline) and then from
GitHub at `HEAD`:

- The files of one component are fetched at the same time, and come back in catalog order. A `Semaphore` keeps at
  most 16 requests in flight per server instance. Measured on 2026-12-29 with `next start` against GitHub (files
  already in GitHub's cache), a six-file component went from 370 ms to 80 ms (median of 12) and a one-file
  component stayed at about 65 ms.
- A request that failed in a way that may pass (network error, a body cut off, a 5xx) is tried once more at once.
  A timeout is not, because it already took 8 seconds.
- `Cache` keeps each component's answer for an hour, an empty one too, and gives requests that ask for the same
  component at the same time one shared read. When a request failed in a way that may pass (a timeout and a 429
  count too), the answer is kept for one minute only.
- `/api/source` sends a full answer with `s-maxage=86400, stale-while-revalidate=604800`, so Vercel's CDN answers
  the next reader of the same component without running the function. Vercel drops that copy on the next deploy,
  and the catalog, and so every `rev`, only changes with a deploy. An answer kept for one minute goes out as
  `private, max-age=60`, which the CDN does not keep.

## Curated catalog sources

`scripts/catalog/sources.ts` lists the libraries: the curated ones in the file and the imported ones in
`scripts/catalog/imported.json`. Each one is a shadcn `registry.json`, read from the library's GitHub repo or from a
snapshot in `scripts/catalog/registries/`.

`bun scripts/build-catalog.ts [id ...]` reads each repo with a blobless clone in `.cache/catalog`, so it needs no API
token. Given ids, it builds only those libraries and keeps the others as the last `data.json` has them. Previews
from the Quire stage win over a library's own media; captures fill in where there is none. `dedupe.ts` keeps one
card per component when a library publishes copies (Animate UI ships styled and primitive versions for Radix, Base
UI and Headless UI).

### The scripts in Effect

- The catalog build, the import and the capture (`capture-catalog.ts`) are Effect programs that Bun runs.
  `effect/cli` reads their flags and writes `--help`, and `@effect/platform-bun` gives them the file system and
  child processes. `scripts/tsconfig.json` type-checks them in `bun run typecheck` and `bun run check:effect`.
- The registry converters in `scripts/import/` stay plain functions and plain scripts. Each one runs once per
  library, by hand, and `stage/install.mjs`, which runs on Node, imports `scripts/import/safe.ts`.
- `Git` (`scripts/catalog/git.ts`) runs git through the child process service and keeps each checkout in a
  `Cache`, so a repository is cloned, listed and read once per run, even when two steps ask for it at the same
  time.
- The build reads six libraries at a time. A library that fails is logged with its first error line and left out
  of the new `data.json`; the others go on. With the clones cached, a full build takes about 0.45 s (1.2 s on
  Node before); without them, about 1.1 s (about 5 s before). The output is the same file.
- The scripts import each Effect module by its path (`effect/Effect`, `@effect/platform-bun/BunServices`), not
  from a package index. Bun runs them without a bundler, so an index evaluates every module it re-exports. With
  the indexes a script took about 260 ms to start; with the paths, about 170 ms (the scripts took about 15 ms
  before Effect).
  Most of what is left is `effect/cli`, which loads `Schema` and `Config`. A build or an import that does any
  work more than pays that back; an import that stops in `discover` takes about 0.15 s longer than before.
- The import runs the catalog step in its own process and reads `imported.json` from disk, so the source that
  `discover` has just written is in the build.
- Each child process of the import runs in its own process group. When the import stops, on an error or on
  Ctrl+C, the group gets SIGTERM, so the stage server and the capture stop with it.

## Importing a library

`bun run import <site> [--repo owner/name]` brings a shadcn-registry library into the catalog with the same
previews as the curated ones. It runs six steps, and `--from` and `--until` run part of them. `bun run import --help`
lists every flag.

| Step | What it does | Stops when |
| --- | --- | --- |
| `discover` | Finds the library in the shadcn directory, its GitHub repo (from the site, or `--repo`), its license and its `registry.json`. Writes the source to `scripts/catalog/imported.json`, the stage settings to `stage/libs.json`, the license text to `scripts/catalog/licenses/<id>.txt` and the library's notice to `THIRD_PARTY_NOTICES.md`. | The license is not MIT, Apache-2.0, BSD, ISC, 0BSD or Unlicense, or it adds the Commons Clause, non-commercial or no-redistribution terms. No registry lists components. |
| `catalog` | Builds the catalog for that library, as `build-catalog.ts <id>` does. | |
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
`navbar-pill`). To refresh the snapshot, fetch the file again and rerun the import.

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

`stage/libs.json` holds what `install.mjs` needs per library: the repo, the folder of built registry items, the
source roots, and whether demos are named `<name>-demo` (`suffix`) or `demo-<name>` (`prefix`). When a built item
is missing, `install.mjs` builds it from the `registry.json` entry and the source files. Relative imports that no
item lists are fetched from the same source root.

Run locally, the import does not upload previews. Run `bun run previews:upload` after the pull request is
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
- Steps call GitHub through the `GitHub` service (`lib/github.ts`). It reads the token, the repository and the base
  branch from `ServerConfig`, checks each answer with Schema, and fails with `GitHubFailed` (with the status) or
  `GitHubOff`. Blobs go up one at a time, because GitHub asks clients to make requests one after another, not at
  the same time, to stay under its secondary rate limits
  ([best practices](https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api)).
- A step reaches the service only inside its body, through `runGitHub`. The workflow bundle keeps the module scope
  of `steps.ts` and drops the step bodies, so a helper there that named the server runtime would load Effect and
  `node:` modules into the workflow sandbox.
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
