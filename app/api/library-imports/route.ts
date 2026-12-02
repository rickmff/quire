import { randomUUID } from "node:crypto";
import { start } from "workflow/api";
import { isAdmin, parseRequest } from "@/lib/imports";
import { clientAddress, rateLimited } from "@/lib/rateLimit";
import { logSuspicious } from "@/lib/security";
import { importLibrary } from "@/workflows/import-library";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const limited = await rateLimited(req, "write");
  if (limited) return limited;
  if (!isAdmin(req)) {
    logSuspicious({ reason: "not-admin", route: "library-imports", client: clientAddress(req) });
    return Response.json({ error: "forbidden" }, { status: 403 });
  }
  const request = parseRequest(await req.json().catch(() => null));
  if (!request) return Response.json({ error: "bad-request" }, { status: 400 });
  const importId = randomUUID().replace(/-/g, "").slice(0, 16);
  const repo = process.env.QUIRE_GITHUB_REPO ?? "rickmff/quire";
  const revision = process.env.VERCEL_GIT_COMMIT_SHA ?? "main";
  const run = await start(importLibrary, [importId, request, repo, revision]);
  return Response.json({ importId, runId: run.runId }, { status: 202 });
}
