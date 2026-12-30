<p align="center">
  <a href="https://quire.fyi"><img src="public/og.png" alt="quire: Keep every component you find. Hand them to your agent." width="100%"></a>
</p>

<p align="center">
  <a href="https://github.com/rickmff/quire/actions/workflows/ci.yml"><img src="https://github.com/rickmff/quire/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/rickmff/quire/releases"><img src="https://img.shields.io/github/v/release/rickmff/quire" alt="Latest release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/rickmff/quire" alt="MIT license"></a>
</p>

## The problem

- Great UI components get bookmarked and lost.
- Your AI agent never sees them, so it builds something generic.

## How Quire solves it

- **One gallery** for every component and library you find.
- **Live cards** show how each component moves.
- **Hand it to your agent** with one click, over MCP, or with the skill.

<p align="center">
  <img src=".github/assets/app-dark.png" alt="The Quire gallery with live component cards" width="100%">
</p>

## Use it with your agent

Add the MCP server to Claude Code:

```bash
claude mcp add --transport http quire https://quire.fyi/api/mcp
```

Any other MCP client, such as Cursor, takes the same URL over HTTP. Or install the skill, which tells the agent when
and how to use Quire:

```bash
npx skills add rickmff/quire --skill quire
```

[docs/mcp.md](docs/mcp.md) lists the tools.

## Run it locally

```bash
bun install
bun run dev
```

Open [localhost:3000](http://localhost:3000). It runs with no keys. Every variable in [.env.example](.env.example) is
optional:

| Variables | What they turn on |
| --- | --- |
| `QUIRE_PROXY_SECRET` | Trust the client address from the Cloudflare proxy |
| `QUIRE_PREVIEWS_URL`, `BLOB_READ_WRITE_TOKEN` | Card previews served from Vercel Blob |
| `QUIRE_CAPTURE_URL`, `QUIRE_CAPTURE_TOKEN` | The optional capture service in `capture/` |
| `QUIRE_ADMIN_TOKEN`, `QUIRE_GITHUB_*` | Importing a library on the server |
| `NEXT_PUBLIC_STAGE_ORIGIN` | Live demos served from their own origin, so the browser can cache them |

## Privacy

quire.fyi loads Vercel Web Analytics and Speed Insights (`app/layout.tsx`) to measure visits and page performance. Neither sets a cookie.

The library you build — saved components and collections — stays in your browser (`localStorage`); it is not uploaded to a Quire account.

The MCP server at https://quire.fyi/api/mcp needs no key and keeps no account: your agent connects over HTTP and reads the public catalog.

## Contribute

- [CONTRIBUTING.md](CONTRIBUTING.md): setup, code rules and checks.
- [docs/architecture.md](docs/architecture.md): how the parts fit together.
- [SECURITY.md](SECURITY.md): report a vulnerability privately.

## License

[MIT](LICENSE). Third-party components: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
