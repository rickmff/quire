import { describe, expect, it } from "vitest";
import { MAX_LINK_ITEMS, codeFrom, collectionUrl, encodeCollection } from "./collectionLink";
import { decodeCollection } from "./collectionLinkRead";

describe("collection links", () => {
  const col = {
    name: "Página inicial",
    items: [
      { id: "magicui/marquee", note: "logos ✨ under the hero" },
      { url: "https://example.com/glow", title: "Glow", install: "npx shadcn add glow" },
    ],
  };

  it("round-trips a collection with accents, emoji and outside links", () => {
    expect(decodeCollection(encodeCollection(col))).toEqual(col);
    expect(decodeCollection(collectionUrl("https://quire.fyi", col))).toEqual(col);
  });

  it("finds the code in a full link or takes the code alone", () => {
    expect(codeFrom("see https://quire.fyi/c/abc_-1 please")).toBe("abc_-1");
    expect(codeFrom("abc")).toBe("abc");
  });

  it("drops empty notes and keeps at most the item limit", () => {
    const many = { name: "Big", items: Array.from({ length: 60 }, (_, n) => ({ id: `lib/c${n}`, note: " " })) };
    const out = decodeCollection(encodeCollection(many))!;
    expect(out.items).toHaveLength(MAX_LINK_ITEMS);
    expect(out.items[0]).toEqual({ id: "lib/c0" });
  });

  it.each([
    "",
    "not base64 !",
    btoa("{}"),
    btoa(JSON.stringify({ v: 1, n: "x", c: [] })),
    btoa(JSON.stringify({ v: 1, n: "x", c: [{ u: "javascript:alert(1)", t: "x" }] })),
    "A".repeat(7000),
  ])("refuses %j", (code) => {
    expect(decodeCollection(code.replace(/=+$/, ""))).toBeNull();
  });
});
