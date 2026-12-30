# The gallery

The page people use: its routes, how it opens, the cards and the state behind them.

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
