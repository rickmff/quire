# The server

The Effect code on the server, and the checks where data comes in.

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
  `/api/mcp` runs on no runtime and loads no Effect code (see [The MCP and the network](network.md)).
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
