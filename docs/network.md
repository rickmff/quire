# The MCP and the network

How the MCP endpoint and the outgoing requests work. To connect an agent, see [mcp.md](mcp.md).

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
