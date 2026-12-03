import "server-only";
import { lookup, type LookupAddress, type LookupOptions } from "node:dns";
import http from "node:http";
import https from "node:https";
import { Readable, type Transform } from "node:stream";
import { createBrotliDecompress, createGunzip, createInflate } from "node:zlib";
import { isPrivateAddress } from "./ip";

type LookupCallback = (err: NodeJS.ErrnoException | null, address: string | LookupAddress[], family?: number) => void;

export function publicLookup(hostname: string, options: LookupOptions, callback: LookupCallback) {
  lookup(hostname, { ...options, all: true }, (err, found) => {
    if (err) return callback(err, "");
    const addresses = found as LookupAddress[];
    const open = process.env.QUIRE_SKIP_DNS_CHECK === "1";
    if (!addresses.length || (!open && addresses.some((a) => isPrivateAddress(a.address))))
      return callback(Object.assign(new Error(`${hostname} resolves to a private address`), { code: "EPRIVATE" }), "");
    if (options.all) callback(null, addresses);
    else callback(null, addresses[0].address, addresses[0].family);
  });
}

const DECODERS: Record<string, () => Transform> = {
  gzip: createGunzip,
  "x-gzip": createGunzip,
  deflate: createInflate,
  br: createBrotliDecompress,
};

const NO_BODY = new Set([204, 205, 304]);

export function pinnedFetch(url: URL, init: { headers?: Record<string, string>; timeout?: number } = {}) {
  return new Promise<Response>((resolve, reject) => {
    const send = url.protocol === "https:" ? https.request : http.request;
    const req = send(
      url,
      {
        method: "GET",
        agent: false,
        lookup: publicLookup as never,
        signal: AbortSignal.timeout(init.timeout ?? 8000),
        headers: { "accept-encoding": "gzip, deflate, br", ...init.headers },
      },
      (res) => {
        const status = res.statusCode ?? 502;
        const headers = new Headers();
        for (const [name, value] of Object.entries(res.headers)) {
          if (name === "content-encoding" || name === "content-length") continue;
          for (const v of Array.isArray(value) ? value : [value]) if (typeof v === "string") headers.append(name, v);
        }
        if (status < 200 || NO_BODY.has(status) || (status >= 300 && status < 400)) {
          res.destroy();
          return resolve(new Response(null, { status: status < 200 ? 502 : status, headers }));
        }
        const decode = DECODERS[String(res.headers["content-encoding"] ?? "").toLowerCase()];
        const body: Readable = decode ? res.pipe(decode()) : res;
        body.on("error", () => res.destroy());
        resolve(new Response(Readable.toWeb(body) as ReadableStream, { status, headers }));
      },
    );
    req.on("error", reject);
    req.end();
  });
}
