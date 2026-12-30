# Security notes

What protects the server and the visitor. To report a problem, follow [SECURITY.md](../SECURITY.md).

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
