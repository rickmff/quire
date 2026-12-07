import { handleRpc, MAX_SOURCE_READS, sourceReads, supportedVersion, unsupportedVersion } from "@/lib/mcp";
import { readCapped } from "@/lib/net";
import { rateLimited } from "@/lib/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY = 256 * 1024;
const MAX_BATCH = 20;
const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "content-type, accept, mcp-session-id, mcp-protocol-version, mcp-method, mcp-name",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...CORS } });

export async function POST(req: Request) {
  const limited = await rateLimited(req, "mcp", CORS);
  if (limited) return limited;
  const version = req.headers.get("mcp-protocol-version");
  if (version && !supportedVersion(version)) return json(unsupportedVersion(version), 400);
  const tooLarge = () => json({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Body too large" } }, 413);
  if (Number(req.headers.get("content-length")) > MAX_BODY) return tooLarge();
  const raw = await readCapped(new Response(req.body), MAX_BODY + 1);
  if (raw === null || Buffer.byteLength(raw) > MAX_BODY) return tooLarge();
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, 400);
  }
  const ctx = { base: new URL(req.url).origin };
  const batch = Array.isArray(body) ? body : [body];
  if (batch.length > MAX_BATCH)
    return json(
      { jsonrpc: "2.0", id: null, error: { code: -32600, message: `At most ${MAX_BATCH} calls per batch` } },
      400,
    );
  if (sourceReads(batch) > MAX_SOURCE_READS)
    return json(
      {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32600, message: `At most ${MAX_SOURCE_READS} get_component_source calls per batch` },
      },
      400,
    );
  if (batch.length > 1) {
    const overBudget = await rateLimited(req, "mcp", CORS, batch.length - 1);
    if (overBudget) return overBudget;
  }
  const out = (await Promise.all(batch.map((m) => handleRpc(m, ctx)))).filter(Boolean);
  if (!out.length) return new Response(null, { status: 202, headers: CORS });
  return json(Array.isArray(body) ? out : out[0]);
}

export async function GET() {
  return new Response("Quire MCP: POST JSON-RPC here.", { status: 405, headers: { allow: "POST", ...CORS } });
}

export async function DELETE() {
  return new Response(null, { status: 204, headers: CORS });
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}
