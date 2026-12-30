# Contributing to Quire

Thanks for helping. Small fixes are as welcome as features.

## Before you start

- **Bug:** open an issue with the steps, what you expected and what happened.
- **Large change** (a new view, a data source, a change to the MCP tools): open an issue first, so we agree on the
  shape before you write it.
- **Security problem:** do not open an issue. Follow [SECURITY.md](SECURITY.md).
- Issues marked [`good first issue`](https://github.com/rickmff/quire/labels/good%20first%20issue) are a good start.

## Set up

You need Bun 1.4 (the version is in `packageManager` in `package.json`) and Node 24 (see `.nvmrc`). Bun installs
the packages and runs the scripts; Next.js runs on Node. No account, key or database is needed.

```bash
git clone --filter=blob:none https://github.com/rickmff/quire.git
cd quire
bun install
bun run dev
```

`--filter=blob:none` downloads about 8 MB instead of 50 MB: the history holds old preview images that the
working tree no longer uses, and Git fetches a file from the history only when you ask for it.

Open [localhost:3000](http://localhost:3000). Every variable in [.env.example](.env.example) is optional; the README
says what each one turns on.

The live demos are in the repository, so every card runs. The recorded stills are not: without
`QUIRE_PREVIEWS_URL` each request under `/previews/` answers 404 and the card shows its live demo instead. To see
the stills too, put `QUIRE_PREVIEWS_URL=https://quire.fyi` in `.env.local`.

## How the code is written

- **No code comments.** Names, types and small functions carry the meaning. What the code cannot say goes in
  the file for its subject, listed in [docs/architecture.md](docs/architecture.md). `bun run check:comments` fails on a comment, so CI fails too.
- **Explicit states.** A part of the UI with a few real states keeps them in one value of a named union.
  `lib/useIntro.ts` is the model.
- **Untrusted links.** Server code that fetches a link a person supplied goes through the `Net` service in
  `lib/net.ts` (`fetchText`, `safeUrl`), never a bare `fetch`.
- **Accessible by default.** What works with a mouse works with the keyboard, focus stays visible, and motion
  respects `prefers-reduced-motion`. The end-to-end tests run axe on every view.
- **Same look, same behavior.** A refactor does not change what the person sees.

[AGENTS.md](AGENTS.md) maps where each part of the code lives.

## Checks

Run these before you push. CI runs the same commands on every pull request.

```bash
bun run check
bun run build
bun run check:bundle
bunx playwright install chromium
bun run test:e2e
```

`bunx playwright install chromium` downloads the browser the end-to-end tests drive. Run it once, and again after
`@playwright/test` changes version.

`bun run check` runs the comment check, Prettier, ESLint, the type check, the Effect diagnostics and the unit tests.
`bun run check:bundle` fails when the browser bundle holds Effect code, which stays on the server, or when
`/api/mcp` loads Effect on its first request. `bun run format` fixes formatting. After you change an MCP tool's
name, text or schema, run `bun run mcp:tools` to write `lib/mcpToolList.json`; a unit test fails until you do.
After you change the libraries or a file in `scripts/catalog/licenses/`, run `bun run notices` to write
`THIRD_PARTY_NOTICES.md`; a unit test holds that file to its sources too.

## Add a library

A library joins the catalog through the import, which reads its registry, builds its live demos and records its
previews.

1. Open a [library proposal](https://github.com/rickmff/quire/issues/new?template=library.yml), so we agree it
   belongs before you run anything.
2. Check that it fits. It needs a public GitHub repository and a license that is MIT, Apache-2.0, BSD, ISC, 0BSD
   or the Unlicense, with no Commons Clause, non-commercial or no-redistribution terms. The import reads the
   `LICENSE` file and stops on any other.
3. Install what the stage needs, once: `cd stage && npm ci && npx playwright install chromium`.
4. Run the import:

   ```bash
   bun run import https://library.site --repo owner/name
   ```

   `bun run import --help` lists the flags; `--from` and `--until` run part of the six steps.
   [Importing a library](docs/importing.md) explains each step and what to do when a
   library is not a plain shadcn registry.

5. Read `stage/out/<id>/summary.md`. It lists every component without a preview or with a render error.
6. Open the pull request with what the import wrote: `scripts/catalog/imported.json`,
   `scripts/catalog/licenses/<id>.txt`, `THIRD_PARTY_NOTICES.md`, `stage/libs.json`, the files in `lib/catalog/`
   and `public/stage/<id>/`. Add a line to the changelog.

The recorded previews in `public/previews/` are not in Git. Attach `public/previews/<id>/` to the pull request as
a zip, and a maintainer uploads them after review.

## Pull requests

- One change per pull request, with a title that says what it does for the person using Quire.
- Add tests for logic you add or fix in `lib/`, `app/api/` and the hooks in `components/`.
- Add a line under **Unreleased** in [CHANGELOG.md](CHANGELOG.md) for anything a user would notice.
- Add a screenshot or a short clip for anything visual.

Every pull request gets a Vercel preview. `main` deploys to [quire.fyi](https://quire.fyi).

## Releases

Quire follows [Semantic Versioning](https://semver.org). Below 1.0, a minor version adds features or changes the MCP
tools, and a patch version fixes.

1. Move the **Unreleased** entries in `CHANGELOG.md` under a new version heading with the date.
2. Run `bun pm version <version> --no-git-tag-version`.
3. Commit, tag the commit `v<version>` and push the tag. The [release workflow](.github/workflows/release.yml)
   checks the tag against `package.json` and publishes the GitHub release.

## License

By contributing you agree that your contribution is released under the [MIT license](LICENSE).
