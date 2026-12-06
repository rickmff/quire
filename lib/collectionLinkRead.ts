import { z } from "zod";
import { MAX_CODE, MAX_LINK_ITEMS, codeFrom, fromBase64Url, type CollectionLink } from "./collectionLink";

const text = (max: number) => z.string().trim().min(1).max(max);

const Item = z.union([
  z.object({ i: text(160), o: text(500).optional() }),
  z.object({
    u: z.url({ protocol: /^https?$/ }).max(500),
    t: text(160),
    s: text(300).optional(),
    o: text(500).optional(),
  }),
]);

const Shape = z.object({ v: z.literal(1), n: text(80), c: z.array(Item).min(1).max(MAX_LINK_ITEMS) });

export function decodeCollection(input: string): CollectionLink | null {
  const code = codeFrom(input);
  if (!code || code.length > MAX_CODE || !/^[A-Za-z0-9_-]+$/.test(code)) return null;
  try {
    const parsed = Shape.safeParse(JSON.parse(fromBase64Url(code)));
    if (!parsed.success) return null;
    return {
      name: parsed.data.n,
      items: parsed.data.c.map((x) =>
        "i" in x
          ? { id: x.i, ...(x.o ? { note: x.o } : {}) }
          : { url: x.u, title: x.t, ...(x.s ? { install: x.s } : {}), ...(x.o ? { note: x.o } : {}) },
      ),
    };
  } catch {
    return null;
  }
}
