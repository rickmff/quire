# Importing a library

How a library gets into the catalog, and what each unusual one needed.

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

`stage/libs.json` holds what `install.mjs` needs per library: the repo, the folder of built registry items, the
source roots, and whether demos are named `<name>-demo` (`suffix`) or `demo-<name>` (`prefix`). When a built item
is missing, `install.mjs` builds it from the `registry.json` entry and the source files. Relative imports that no
item lists are fetched from the same source root.

Run locally, the import does not upload previews. Run `bun run previews:upload` after the pull request is
reviewed.

## The import agent on Vercel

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

## Notes on each library

### Prestige UI

Prestige UI ships no demos, so every component that needs data or a label has one there, with inline SVG images so
the capture makes no network requests.

### uibrik

uibrik ships no demos. Its text effects take a `play` count that must be a number, and its shader
backgrounds fill their parent, so they render nothing on their own. `stage/custom/uibrik` gives each of them data, a
size, or a timer that bumps `play` so the demo shows the effect. The props come from each component's "Render it"
section at `https://uibrik.com/components/<name>.md`. Five components (email composer, event feed, open source, org
chart, testimonial carousel) load their default avatars from uibrik.com, which the cloud capture cannot reach.

### DesignMe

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

### SakaniUI

SakaniUI (sakaniui.com) is not a shadcn registry. It ships as one npm package, `@sakaniui/react`, styled by
CSS modules and two global stylesheets, and its docs group several components on one page (Finance, Notifications,
the block pages). The cloud cannot reach the site, so the page list was copied from the docs by hand and saved as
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

### Bklit UI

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

### BoardUI

BoardUI (boardui.com) is not a shadcn registry. Its CLI (`npx boardui add`) reads from the site, which the cloud
cannot reach, and the public repository `BoardUI/boardui` holds only the free tier as a Next.js app with every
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
