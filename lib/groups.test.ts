import { describe, expect, it } from "vitest";
import { groupLabel, mix } from "./groups";

describe("groupLabel", () => {
  it("labels families and types in the plural the sidebar uses", () => {
    expect(groupLabel("Effect")).toBe("Effects");
    expect(groupLabel("Effect/text-effect")).toBe("Text effects");
    expect(groupLabel("Other")).toBe("Other");
  });
});

describe("mix", () => {
  it("deals libraries in turn, items with a preview first", () => {
    const list = [
      { id: "a1", library: "a", preview: "x" },
      { id: "a2", library: "a", preview: "x" },
      { id: "b1", library: "b", preview: "x" },
      { id: "a3", library: "a" },
    ];
    expect(mix(list).map((i) => i.id)).toEqual(["a1", "b1", "a2", "a3"]);
  });
});
