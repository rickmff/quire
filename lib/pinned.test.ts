import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { gzipSync } from "node:zlib";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { pinnedFetch, publicLookup } from "./pinned";

let server: Server;
let origin: string;

beforeAll(async () => {
  server = createServer((req, res) => {
    if (req.url === "/moved") return res.writeHead(302, { location: "/there" }).end();
    if (req.url === "/gzip")
      return res.writeHead(200, { "content-encoding": "gzip", "content-type": "text/plain" }).end(gzipSync("packed"));
    res.writeHead(200, { "content-type": "text/plain", "x-agent": String(req.headers["user-agent"]) }).end("plain");
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  origin = `http://localhost:${(server.address() as AddressInfo).port}`;
});

afterAll(() => new Promise((done) => server.close(done)));
afterEach(() => vi.unstubAllEnvs());

describe("publicLookup", () => {
  it("refuses a name that resolves to a private address", async () => {
    const err = await new Promise<NodeJS.ErrnoException | null>((done) =>
      publicLookup("localhost", {}, (e) => done(e)),
    );
    expect(err?.code).toBe("EPRIVATE");
  });

  it("passes the error of a name that does not resolve", async () => {
    const err = await new Promise<NodeJS.ErrnoException | null>((done) =>
      publicLookup("no-such-host.invalid", {}, (e) => done(e)),
    );
    expect(err).not.toBeNull();
    expect(err?.code).not.toBe("EPRIVATE");
  });
});

describe("pinnedFetch", () => {
  it("does not connect to a host that resolves to a private address", async () => {
    await expect(pinnedFetch(new URL(`${origin}/`))).rejects.toMatchObject({ code: "EPRIVATE" });
  });

  it("reads a page, sends the headers and unpacks gzip when the check is off", async () => {
    vi.stubEnv("QUIRE_SKIP_DNS_CHECK", "1");
    const plain = await pinnedFetch(new URL(`${origin}/`), { headers: { "user-agent": "QuireTest" } });
    expect(plain.status).toBe(200);
    expect(plain.headers.get("x-agent")).toBe("QuireTest");
    expect(await plain.text()).toBe("plain");
    const packed = await pinnedFetch(new URL(`${origin}/gzip`));
    expect(await packed.text()).toBe("packed");
  });

  it("hands a redirect back without following it", async () => {
    vi.stubEnv("QUIRE_SKIP_DNS_CHECK", "1");
    const res = await pinnedFetch(new URL(`${origin}/moved`));
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("/there");
  });
});
