import { describe, expect, it } from "vitest";
import { cleanLibrary, webUrl } from "./libraryShape";

const mark = {
  id: "a",
  url: "https://a.dev/x",
  title: "A",
  library: "a.dev",
  tags: ["x"],
  collectionId: null,
  createdAt: 1,
};

describe("webUrl", () => {
  it("keeps http and https links only", () => {
    expect(webUrl("https://a.dev/x")).toBe("https://a.dev/x");
    expect(webUrl("javascript:alert(1)")).toBeUndefined();
    expect(webUrl("data:text/html,x")).toBeUndefined();
    expect(webUrl("not a url")).toBeUndefined();
    expect(webUrl({})).toBeUndefined();
  });
});

describe("cleanLibrary", () => {
  it("refuses a value that is not a library", () => {
    for (const bad of [null, 5, "x", [], {}, { bookmarks: "x" }]) expect(cleanLibrary(bad)).toBeNull();
  });

  it("keeps a well-formed library as it is", () => {
    const lib = {
      version: 1,
      bookmarks: [{ ...mark, note: "n", image: "https://a.dev/i.png", dependencies: ["motion"], ref: "magicui/x" }],
      collections: [
        { id: "c", name: "C", createdAt: 2 },
        { id: "h", name: "H", icon: "heart", createdAt: 3 },
      ],
      mode: "scratch",
      sources: ["magicui"],
      siteOrder: ["a.dev"],
    };
    expect(cleanLibrary(lib)).toEqual(lib);
  });

  it("drops bookmarks with a link that is not a web link or with missing text", () => {
    const out = cleanLibrary({
      bookmarks: [
        mark,
        { ...mark, id: "js", url: "javascript:alert(document.domain)" },
        { ...mark, id: "none", url: {} },
        { ...mark, id: 5 },
        { ...mark, id: "t", title: null },
        "junk",
        null,
      ],
    });
    expect(out?.bookmarks.map((b) => b.id)).toEqual(["a"]);
    expect(out?.collections).toEqual([]);
  });

  it("repairs fields of the wrong type instead of keeping them", () => {
    const out = cleanLibrary({
      bookmarks: [
        { ...mark, tags: "x", collectionId: 7, createdAt: "now", image: "javascript:1", note: 4, library: 9 },
      ],
      collections: [{ id: "c" }, { id: "d", name: "D" }],
      mode: "other",
      sources: [1, "magicui"],
    });
    expect(out?.bookmarks[0]).toEqual({ ...mark, tags: [], collectionId: null, createdAt: 0, library: "" });
    expect(out?.collections).toEqual([{ id: "d", name: "D", createdAt: 0 }]);
    expect(out?.mode).toBeUndefined();
    expect(out?.sources).toEqual(["magicui"]);
  });

  it("keeps a known collection icon and drops the default, an unknown one or a wrong type", () => {
    const out = cleanLibrary({
      bookmarks: [],
      collections: [
        { id: "a", name: "A", icon: "rocket" },
        { id: "b", name: "B", icon: "folder" },
        { id: "c", name: "C", icon: "<svg onload=x>" },
        { id: "d", name: "D", icon: 4 },
      ],
    });
    expect(out?.collections).toEqual([
      { id: "a", name: "A", icon: "rocket", createdAt: 0 },
      { id: "b", name: "B", createdAt: 0 },
      { id: "c", name: "C", createdAt: 0 },
      { id: "d", name: "D", createdAt: 0 },
    ]);
  });
});
