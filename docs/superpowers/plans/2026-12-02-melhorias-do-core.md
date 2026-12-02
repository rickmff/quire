# Melhorias do core do Quire: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fechar os riscos de segurança e as lacunas de qualidade que a análise do core encontrou, sem mudar o que o
Quire faz para quem usa.

**Architecture:** Cada tarefa mexe numa fronteira só: o stage ganha uma origem própria, o fetch de saída fixa o IP
que validou, a fonte servida aos agents fica presa ao commit revisado, a chave da biblioteca ganha 128 bits, header e
troca, o MCP conta cada chamada de um batch, o workflow de import separa recusa de falha. As outras tarefas são poda e
testes.

**Tech Stack:** Next.js 16.4 (App Router, `proxy.ts`), React 19.3, TypeScript 5.9, Vitest 5, Playwright 1.65, Node 24,
`undici` 7, Upstash Redis REST, Vercel Workflow e Sandbox.

**Spec:** a análise "Análise do core do Quire" (https://claude.ai/artifact/EF2Ea82Dtnsx9yynsG111c), seções Segurança,
Qualidade e Recomendações. Base lida: `main` em `ab92f8f`.

## Global Constraints

- Sem comentários no código. `npm run check:comments` falha neles. O porquê vai em `docs/architecture.md`.
- Arquivos com no máximo 400 linhas (`max-lines` em `eslint.config.mjs`).
- Antes de terminar cada tarefa: `npm run check` e `npm run build` passam.
- Node 24 (`engines`, `.nvmrc`).
- Commits com autor e committer `HENRIQUE MATOS <rickmff@gmail.com>`, sem trailers de co-autoria.
- Cada mudança também entra no checkout local da pessoa (`C:\Users\rickm\Documents\Code`, branch
  `claude/project-thread-y7gis7`), com commit local e sem push.
- Leia o guia em `node_modules/next/dist/docs/` antes de usar uma API do Next. Esta versão mudou (Middleware agora é
  `proxy.ts`).
- Mudou um comportamento descrito em `docs/architecture.md`: atualize a doc no mesmo commit.

## Review Focus

1. **Demo que busca recurso externo sob a CSP nova do stage.** A pessoa espera que todas as demos que funcionam hoje
   continuem funcionando. Teste: Task 1, `e2e/gallery.spec.ts` "live demo loads under the stage CSP".
2. **Redirect que aponta para IP privado.** Um site público que redireciona para `169.254.169.254` deve ser recusado em
   todo salto, inclusive com o IP fixado. Teste: Task 2, "refuses a redirect hop that resolves to a private address".
3. **Chave antiga depois da troca.** Depois de trocar a chave, a antiga não deve mais ler nada. Teste: Task 4,
   "rotating deletes the old key".
4. **Batch do MCP que estoura o limite no meio.** Um batch maior que o saldo deve ser recusado inteiro com 429, sem
   executar parte. Teste: Task 5, "refuses a batch larger than what is left".
5. **Library sem `ref` no catálogo.** Componentes de uma library importada antes da Task 3 continuam com fonte. Teste:
   Task 3, "falls back to the registry when the library has no ref".

---

### Task 1: Servir o stage de uma origem própria

O código de terceiros das demos sai da origem que guarda a chave da biblioteca. Com
`NEXT_PUBLIC_QUIRE_STAGE_ORIGIN` vazio, tudo continua como hoje (dev e local).

**Files:**

- Create: `lib/stageOrigin.ts`, `lib/stageOrigin.test.ts`, `proxy.ts`
- Modify: `components/gallery/Preview.tsx:75` e `:121`, `lib/mcp.ts:39`, `next.config.ts` (CSP e headers do
  stage), `stage/template/src/main.tsx:51`, `.env.example`, `docs/architecture.md` (seção Security, item das demos)
- Test: `lib/stageOrigin.test.ts`, `e2e/gallery.spec.ts`

**Interfaces:**

- Produces:
  - `stageOrigin(env?: string): string` devolve a origem sem barra final, ou `""` quando não há.
  - `stageUrl(src: string, origin?: string): string` junta a origem a um `live.src` relativo (`/stage/...`).
  - `isStageMessage(origin: string, here: string, stage: string): boolean` é `origin === (stage || here)`.
  - `routeStage(url: URL, host: string, stage: string): { kind: "next" } | { kind: "notFound" } | { kind: "redirect";
    to: string }`.

- [ ] **Step 1: Write the failing tests** em `lib/stageOrigin.test.ts`

```ts
describe("stageOrigin", () => {
  it("is empty without the variable", () => expect(stageOrigin("")).toBe(""));
  it("drops the trailing slash", () => expect(stageOrigin("https://stage.quire.fyi/")).toBe("https://stage.quire.fyi"));
});
describe("stageUrl", () => {
  it("keeps a relative src on the same origin", () =>
    expect(stageUrl("/stage/a/index.html?c=x", "")).toBe("/stage/a/index.html?c=x"));
  it("prefixes the stage origin", () =>
    expect(stageUrl("/stage/a/index.html?c=x", "https://stage.quire.fyi")).toBe(
      "https://stage.quire.fyi/stage/a/index.html?c=x",
    ));
});
describe("isStageMessage", () => {
  it("accepts the page's own origin without a stage origin", () =>
    expect(isStageMessage("https://quire.fyi", "https://quire.fyi", "")).toBe(true));
  it("accepts only the stage origin when there is one", () => {
    expect(isStageMessage("https://stage.quire.fyi", "https://quire.fyi", "https://stage.quire.fyi")).toBe(true);
    expect(isStageMessage("https://quire.fyi", "https://quire.fyi", "https://stage.quire.fyi")).toBe(false);
  });
});
describe("routeStage", () => {
  const s = "https://stage.quire.fyi";
  it("serves /stage/ on the stage host", () =>
    expect(routeStage(new URL(`${s}/stage/a/index.html`), "stage.quire.fyi", s)).toEqual({ kind: "next" }));
  it("serves nothing else on the stage host", () =>
    expect(routeStage(new URL(`${s}/app`), "stage.quire.fyi", s)).toEqual({ kind: "notFound" }));
  it("sends /stage/ on the app host to the stage host", () =>
    expect(routeStage(new URL("https://quire.fyi/stage/a/index.html?c=x"), "quire.fyi", s)).toEqual({
      kind: "redirect",
      to: `${s}/stage/a/index.html?c=x`,
    }));
  it("does nothing without a stage origin", () =>
    expect(routeStage(new URL("https://quire.fyi/stage/a/"), "quire.fyi", "")).toEqual({ kind: "next" }));
});
```

- [ ] **Step 2: Run** `npx vitest run lib/stageOrigin.test.ts`. Expected: FAIL, module not found.

- [ ] **Step 3: Implement `lib/stageOrigin.ts`** com as quatro funções acima. `stageOrigin` lê
      `process.env.NEXT_PUBLIC_QUIRE_STAGE_ORIGIN` quando o argumento não vem.

- [ ] **Step 4: Run** `npx vitest run lib/stageOrigin.test.ts`. Expected: PASS.

- [ ] **Step 5: Ligue as funções ao app**
  - `components/gallery/Preview.tsx`: `src` passa por `stageUrl`; o filtro de mensagem usa
    `isStageMessage(e.origin, location.origin, stageOrigin())`.
  - `lib/mcp.ts`: `liveDemo` usa `stageUrl(c.live.src, stageOrigin())` quando há origem, e `${base}${c.live.src}`
    quando ela é vazia.
  - `stage/template/src/main.tsx`: `tell` posta com `targetOrigin` `"*"`. As mensagens levam só `ready` e `escape`, e
    quem confere é o app.
  - `proxy.ts`: exporta `proxy(request: NextRequest)` que chama `routeStage` e responde `NextResponse.next()`, 404 ou
    redirect 308. `config.matcher`: `["/stage/:path*", "/((?!_next/).*)"]`.
  - `next.config.ts`: `frame-src 'self'` vira `frame-src 'self' <stage>` quando há origem. A regra `/stage/:path*` passa
    a mandar `frame-ancestors 'self' <app>` (o app é `https://quire.fyi`, de `lib/seo.ts`), mais
    `default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:
    https:; font-src 'self' data:; connect-src 'self'`.
  - `.env.example`: `NEXT_PUBLIC_QUIRE_STAGE_ORIGIN=`.

- [ ] **Step 6: Rebuild o stage** para levar o novo `main.tsx`: `bash stage/setup.sh && bash stage/build.sh`. Expected:
      cada library imprime a contagem de arquivos, sem erro de Vite.

- [ ] **Step 7: Write the e2e test** "live demo loads under the stage CSP" em `e2e/gallery.spec.ts`: passe o mouse num
      card de cada library (animate-ui, magicui, prestige, uibrik); espere o frame do card chegar a opacidade 1; conte
      os eventos `securitypolicyviolation` dentro do frame e espere 0. A troca de host em si fica coberta pelos testes
      de `routeStage` e `isStageMessage`.

- [ ] **Step 8: Run** `npm run build && npm run test:e2e`. Expected: PASS, nenhuma violação de CSP.

- [ ] **Step 9: Atualize `docs/architecture.md`**: o item "Live demos in `/stage/` run on the same origin" passa a
      dizer que, com a variável, as demos rodam em outra origem e não alcançam o `localStorage` do app.

- [ ] **Step 10: Commit** `git commit -m "Serve the live demos from their own origin"`

**Ação da pessoa depois do merge:** adicionar `stage.quire.fyi` ao projeto `quire` na Vercel, criar o CNAME no
Cloudflare e definir `NEXT_PUBLIC_QUIRE_STAGE_ORIGIN=https://stage.quire.fyi` em Production e Preview.

---

### Task 2: Fixar o IP validado no fetch de saída

Hoje `safeUrl` resolve o DNS e o `fetch` resolve de novo. Um host que troca de IP entre as duas consultas chega à rede
interna.

**Files:**

- Modify: `lib/net.ts`, `package.json` (dependência `undici` em `^7`)
- Test: `lib/net.test.ts`

**Interfaces:**

- Produces: `guardedLookup(hostname: string, options: object, callback: (err: Error | null, address?: string |
  LookupAddress[], family?: number) => void): void` e um `Agent` do `undici` com `connect: { lookup: guardedLookup }`,
  passado como `dispatcher` em todo `fetch` de `fetchText`.
- `safeUrl`, `fetchText` e `fetchJSON` mantêm as assinaturas.

- [ ] **Step 1: Write the failing tests** em `lib/net.test.ts`, reaproveitando o mock de `node:dns/promises` e
      adicionando o mesmo para `node:dns` (`lookup` com callback):

```ts
describe("guardedLookup", () => {
  it("passes a public address through", async () => {
    const out = await new Promise((ok) => guardedLookup("public.example", { all: true }, (e, a) => ok([e, a])));
    expect(out).toEqual([null, [{ address: "93.184.216.34", family: 4 }]]);
  });
  it("fails when the name resolves to a private address", async () => {
    const [err] = await new Promise<[Error | null]>((ok) => guardedLookup("rebind.example", { all: true }, (e) => ok([e])));
    expect(err?.message).toBe("blocked-address");
  });
});
it("refuses a redirect hop that resolves to a private address", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 302, headers: { location: "http://metadata.example/" } })));
  expect(await fetchText("https://public.example/")).toBeNull();
});
it("sends every request through the pinned dispatcher", async () => {
  const f = vi.fn(async () => new Response("ok"));
  vi.stubGlobal("fetch", f);
  await fetchText("https://public.example/");
  expect(f.mock.calls[0][1]).toHaveProperty("dispatcher");
});
```

- [ ] **Step 2: Run** `npx vitest run lib/net.test.ts`. Expected: FAIL, `guardedLookup` is not exported.

- [ ] **Step 3: Implement** `guardedLookup` em `lib/net.ts` com `lookup` de `node:dns` (callback, `all: true`),
      recusando com `new Error("blocked-address")` se qualquer endereço passar em `isPrivateAddress`. Com
      `QUIRE_SKIP_DNS_CHECK=1`, não recusa. Crie um `Agent` no topo do módulo e passe `dispatcher` em `fetchText`.

- [ ] **Step 4: Run** `npx vitest run lib/net.test.ts`. Expected: PASS.

- [ ] **Step 5: Atualize `docs/architecture.md`** (item de `lib/net.ts`): a conexão usa o IP que passou na checagem.

- [ ] **Step 6: Commit** `git commit -m "Pin outbound fetches to the address that passed the check"`

---

### Task 3: Servir aos agents a fonte do commit revisado

`get_component_source` e `/api/source` leem hoje o registry ao vivo do site e o `HEAD` do GitHub. Depois desta tarefa,
leem o commit que o build do catálogo viu, e o registry ao vivo vira fallback.

**Files:**

- Modify: `scripts/catalog/git.ts`, `scripts/build-catalog.ts:139-251`, `lib/catalog/schema.ts` (`CatalogLibrary`),
  `lib/catalog/index.ts`, `lib/source.ts`, `lib/mcp.ts:192`, `app/api/source/route.ts:13`, `lib/catalog/data.json`
  (regenerado), `docs/architecture.md` (seção "Reading component sites")
- Test: `lib/source.test.ts`

**Interfaces:**

- Produces:
  - `Checkout` ganha `ref: string` (saída de `git rev-parse <branch>` no clone).
  - `CatalogLibrary` ganha `ref?: string`.
  - `libraryRef(c: CatalogComponent): string | undefined` em `lib/catalog/index.ts`.
  - `readSource(c: CatalogComponent, ref?: string): Promise<SourceResult | null>`. Com `ref`, tenta primeiro o GitHub
    em `https://raw.githubusercontent.com/<repo>/<ref>/<path>`, depois o registry. Sem `ref`, a ordem de hoje.

- [ ] **Step 1: Write the failing tests** em `lib/source.test.ts`

```ts
it("reads GitHub at the reviewed commit first when the library has a ref", async () => {
  const urls: string[] = [];
  stubFetch((u) => (urls.push(u), new Response("export const A = 1")));
  const out = await readSource(component({ item: "https://r.dev/c.json", repo: "o/r", files: ["a.tsx"] }), "abc123");
  expect(urls[0]).toBe("https://raw.githubusercontent.com/o/r/abc123/a.tsx");
  expect(out?.from).toBe("https://github.com/o/r/tree/abc123");
});
it("falls back to the registry when the library has no ref", async () => {
  const urls: string[] = [];
  stubFetch((u) => (urls.push(u), Response.json({ files: [{ path: "a.tsx", content: "x" }] })));
  await readSource(component({ item: "https://r.dev/d.json", repo: "o/r", files: ["a.tsx"] }));
  expect(urls[0]).toBe("https://r.dev/d.json");
});
```

  (`stubFetch` e `component` seguem os helpers que o arquivo já usa. Use ids diferentes por teste por causa do cache.)

- [ ] **Step 2: Run** `npx vitest run lib/source.test.ts`. Expected: FAIL nos dois testes novos.

- [ ] **Step 3: Implement** `readSource(c, ref)`. A chave do cache passa a ser `` `${c.id}@${ref ?? ""}` ``.
      `fromGitHub(repo, paths, ref = "HEAD")` monta `from` como `https://github.com/<repo>/tree/<ref>` quando há ref.

- [ ] **Step 4: Run** `npx vitest run lib/source.test.ts`. Expected: PASS.

- [ ] **Step 5: Leve o ref pelo build.** `checkout` devolve `ref`; `build-catalog.ts` grava `ref` em cada
      `libraries.push`. `libraryRef` lê o mapa `libraryById`. `lib/mcp.ts` e `app/api/source/route.ts` chamam
      `readSource(c, libraryRef(c))`.

- [ ] **Step 6: Regenere o catálogo** com `node scripts/build-catalog.ts`. Expected: "4 libraries, 359 components";
      `git diff lib/catalog/data.json` mostra só `ref` novo nas 4 libraries e `generatedAt`.

- [ ] **Step 7: Run** `npm run check`. Expected: PASS.

- [ ] **Step 8: Commit** `git commit -m "Serve component source from the commit the catalog reviewed"`

---

### Task 4: Chave da biblioteca com 128 bits, header no MCP e troca de chave

**Files:**

- Modify: `lib/store.ts:248-252` (`newSyncKey`), `lib/kv.ts` (tipo `KV` e as três implementações),
  `app/api/library/[key]/route.ts`, `lib/sync.ts`, `components/app/useLibraryActions.ts`, `components/App.tsx`,
  `components/gallery/Agents.tsx`, `docs/architecture.md` (seções "Synced libraries" e Security)
- Create: `app/api/library/[key]/route.test.ts`
- Test: `lib/store.test.tsx`, `lib/kv.test.ts`, `app/api/library/[key]/route.test.ts`

**Interfaces:**

- Produces:
  - `newSyncKey(): string` com 32 caracteres hex de 16 bytes aleatórios (`KEY_RE` já aceita).
  - `KV.del(key: string): Promise<void>` em `upstash` (`["DEL", key]`), `cloudflare` (`DELETE` no mesmo URL) e
    `files` (`rm` com `force: true`). `withFallback.del` apaga nos dois.
  - `deleteLibrary(key: string): Promise<void>` em `lib/sync.ts`.
  - `DELETE /api/library/:key`: cross-site 403, limite `write`, `bad-key` 400, `no-store` 503, sucesso 204.
  - `rotateSyncKey(): Promise<void>` em `useLibraryActions`: gera chave nova, faz `pushLibrary` nela, depois `DELETE`
    na antiga, e só então grava a nova no store. Falha no push: mantém a antiga e mostra "Could not rotate the key".
  - `Agents` recebe `onRotate: () => void`.

- [ ] **Step 1: Write the failing tests**
  - `lib/store.test.tsx`: `expect(newSyncKey()).toMatch(/^[0-9a-f]{32}$/)`.
  - `lib/kv.test.ts`: `files().del` apaga o que `put` gravou (`get` devolve `null` depois).
  - `app/api/library/[key]/route.test.ts`, com `QUIRE_FILE_STORE=1` e `NODE_ENV=test`:
    - "rotating deletes the old key": `PUT` numa chave, `DELETE` nela (204), `GET` nela dá 404.
    - "refuses a cross-site delete": `DELETE` com `sec-fetch-site: cross-site` dá 403.
    - "refuses a malformed key": `DELETE /api/library/UP` dá 400.

- [ ] **Step 2: Run** `npx vitest run lib/store.test.tsx lib/kv.test.ts app/api/library`. Expected: FAIL.

- [ ] **Step 3: Implement** `newSyncKey`, `KV.del`, `deleteLibrary` e o handler `DELETE`.

- [ ] **Step 4: Run** os mesmos testes. Expected: PASS.

- [ ] **Step 5: Ligue a troca na UI.** `Agents.tsx` mostra "Rotate key" ao lado de "Sync now" quando há chave. A
      linha do Claude Code passa a `claude mcp add --transport http quire "<origin>/api/mcp" --header "x-quire-key:
      <key>"`. O bloco do Cursor ganha `headers: { "x-quire-key": key }` e perde a query. A linha do Codex mantém
      `?key=`.

- [ ] **Step 6: Atualize `docs/architecture.md`**: "at least 124 bits" vira "128 bits"; documente a troca de chave e o
      `DELETE`.

- [ ] **Step 7: Run** `npm run check`. Expected: PASS.

- [ ] **Step 8: Commit** `git commit -m "Use 128-bit library keys, pass them as a header and let people rotate them"`

---

### Task 5: Contar cada chamada de um batch do MCP no limite

**Files:**

- Modify: `lib/rateLimit.ts`, `app/api/mcp/route.ts`
- Test: `lib/rateLimit.test.ts`, `lib/rateLimitRoute.test.ts`

**Interfaces:**

- Produces:
  - `createRateLimiter(window, now)` devolve `(client: string, cost?: number) => Verdict`. `cost` padrão 1.
  - `createSharedRateLimiter(...)` devolve `(client: string, cost?: number) => Promise<Verdict>`, com `INCRBY`.
  - `rateLimited(req, route, extraHeaders?, cost?)`.
- Recusa: quando `count + cost > max`, nada é somado e a resposta é 429.

- [ ] **Step 1: Write the failing tests**
  - `lib/rateLimit.test.ts`: com `{ max: 5, windowMs: 1000 }`, `limit("a", 3)` ok, `limit("a", 3)` recusado,
    `limit("a", 2)` ok.
  - `lib/rateLimitRoute.test.ts` "refuses a batch larger than what is left": sem Redis, 110 POSTs de uma chamada cada
    em `/api/mcp` passam; um batch de 20 chamadas dá 429 e `handleRpc` não roda (`vi.mock("@/lib/mcp")` com um
    `handleRpc` falso que conta as chamadas).

- [ ] **Step 2: Run** `npx vitest run lib/rateLimit.test.ts lib/rateLimitRoute.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement.** No route do MCP, faça o parse do corpo antes do limite e passe
      `Array.isArray(body) ? body.length : 1` como custo. O limite de tamanho do corpo continua antes do parse.

- [ ] **Step 4: Run** os mesmos testes. Expected: PASS.

- [ ] **Step 5: Commit** `git commit -m "Count every call in an MCP batch against the rate limit"`

---

### Task 6: Separar recusa de licença de falha no import

**Files:**

- Modify: `workflows/import-library/index.ts:26-41`, `workflows/import-library/steps.ts`
- Test: `workflows/import-library/steps.test.ts` (novo)

**Interfaces:**

- Produces: `isLicenseRefusal(log: string | undefined): boolean` em `steps.ts`, verdadeiro quando o log contém
  `license refused:` (texto de `scripts/import-library.ts:115`).
- `phase` lança `Refused` só quando `name === "discover" && isLicenseRefusal(r.log)`.

- [ ] **Step 1: Write the failing test**

```ts
it("treats only a license refusal as refused", () => {
  expect(isLicenseRefusal("discover: license refused: Commons Clause.")).toBe(true);
  expect(isLicenseRefusal("discover: could not load https://x.dev. Check the URL")).toBe(false);
  expect(isLicenseRefusal(undefined)).toBe(false);
});
```

- [ ] **Step 2: Run** `npx vitest run workflows`. Expected: FAIL.

- [ ] **Step 3: Implement** `isLicenseRefusal` e use em `phase`.

- [ ] **Step 4: Run** `npx vitest run workflows`. Expected: PASS.

- [ ] **Step 5: Commit** `git commit -m "Mark an import as refused only when the license is refused"`

---

### Task 7: Podar os caminhos mortos do build do catálogo

Todas as fontes são `kind: "registry"`. Os ramos `manual`, `mdx`, `pages` e o caminho `reactbits` não rodam.

**Files:**

- Modify: `scripts/catalog/sources.ts` (`kind` só `"registry"`), `scripts/build-catalog.ts` (remove
  `reactBitsCategories`, os ramos `manual` e `mdx`/`pages`, e o import de `manual.json`), `docs/architecture.md`
  (tabela "Curated catalog sources")
- Delete: `scripts/catalog/manual.json`

- [ ] **Step 1: Confirme que nada usa os ramos**: `grep -rn 'kind: "\(mdx\|pages\|manual\)"\|reactbits'
      scripts/catalog/sources.ts scripts/catalog/imported.json`. Expected: nenhuma linha.

- [ ] **Step 2: Remova** os ramos e o arquivo.

- [ ] **Step 3: Regenere** com `node scripts/build-catalog.ts`. Expected: "4 libraries, 359 components" e
      `git diff --stat lib/catalog/data.json` só com `generatedAt` (ou nada, se a data for a mesma).

- [ ] **Step 4: Run** `npm run check`. Expected: PASS.

- [ ] **Step 5: Commit** `git commit -m "Drop catalog source kinds that no library uses"`

---

### Task 8: Testes de contrato e cobertura das rotas

**Files:**

- Create: `skills/quire/skill.test.ts`, `app/api/mcp/route.test.ts`
- Modify: `skills/quire/SKILL.md` (cita `list_libraries`), `lib/mcp.ts` (exporta `TOOL_NAMES: string[]`),
  `vitest.config.mts` (cobertura)

**Interfaces:**

- Consumes: `DELETE` e os testes de rota da Task 4; o custo por batch da Task 5.
- Produces: `TOOL_NAMES` em `lib/mcp.ts`, derivado de `TOOLS.map((t) => t.name)`.

- [ ] **Step 1: Write the failing tests**
  - `skills/quire/skill.test.ts`: lê `SKILL.md` e espera que cada nome de `TOOL_NAMES` apareça entre crases.
  - `app/api/mcp/route.test.ts`: `GET` dá 405 com `allow: POST`; corpo de 300 KB dá 413; JSON inválido dá 400 com
    `-32700`; batch de 21 dá 400; `initialize` dá 200 com `serverInfo.name` `quire`; só notificação dá 202.

- [ ] **Step 2: Run** `npx vitest run skills app/api/mcp`. Expected: FAIL (skill sem `list_libraries`, `TOOL_NAMES`
      não existe).

- [ ] **Step 3: Implement** `TOOL_NAMES` e acrescente `list_libraries` à lista de tools em `SKILL.md`.

- [ ] **Step 4: Coloque as rotas na cobertura.** Em `vitest.config.mts`, `include` ganha `"app/api/library/**/*.ts"` e
      `"app/api/mcp/**/*.ts"`, com `thresholds` `"app/api/**": { lines: 70, statements: 70, functions: 70, branches:
      60 }`.

- [ ] **Step 5: Run** `npm test -- --coverage`. Expected: PASS, sem limiar violado.

- [ ] **Step 6: Commit** `git commit -m "Test the MCP route and keep the skill in step with its tools"`

---

## Ações da pessoa (fora do código)

| Quando | Ação |
| --- | --- |
| Depois da Task 1 | Domínio `stage.quire.fyi` na Vercel, CNAME no Cloudflare, `NEXT_PUBLIC_QUIRE_STAGE_ORIGIN` |
| Depois da Task 1 em produção | Ligar Upstash Redis no projeto `quire` da conta `rickmff` (hoje não há KV em produção) |
| Qualquer hora | No projeto de produção, conferir se `QUIRE_PROXY_SECRET` e `BLOB_READ_WRITE_TOKEN` são Sensitive e se o token do Blob está fora de Preview |
| Já | Criar `QUIRE_PROXY_SECRET` no projeto `quire` (conta `rickmff`) e a Transform Rule do `x-quire-proxy` no Cloudflare. Hoje o rate limit conta por IP do Cloudflare, e pessoas diferentes dividem o contador |

## Fora deste plano

Cada um destes pede uma decisão ou um plano próprio antes do código:

- Tirar `public/stage/` do Git (build no CI ou Blob). Combina com a Task 1, mas muda o pipeline de import.
- Definir o que "sincronizar" significa: publicar para agents, ou multi-aparelho com pull e merge.
- Busca e `recommend` para 10x o catálogo (sinônimos por library ou embeddings).
- Teste que trava os valores landing ↔ shader ↔ `lib/deal.ts`.
- Log drain e alerta para `kind: "security"` (pede plano pago na Vercel).
