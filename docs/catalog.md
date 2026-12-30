# The catalog

Where components come from, and how the catalog is built.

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
