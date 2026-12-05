import { describe, expect, it } from "vitest";
import {
  DEFAULT_FAMILY,
  NO_FILTER,
  applyFilter,
  familyFacets,
  filterSearch,
  interactionFacets,
  parseFilter,
  resolveFilter,
  typeFacets,
} from "./filters";

const item = (type: string, ...triggers: string[]) => ({ type, triggers });
const items = [
  item("button", "hover"),
  item("button", "click", "state"),
  item("input"),
  item("background", "loop"),
  item("text-effect", "hover"),
  item("text-effect"),
  item("motion", "scroll"),
  item("other"),
  item("other"),
  item("other"),
  item("other"),
  item("other"),
];

describe("facets", () => {
  it("counts families, biggest first, Other last", () => {
    expect(familyFacets(items)).toEqual([
      { id: "Effect", name: "Effects", count: 4 },
      { id: "Input", name: "Inputs", count: 3 },
      { id: "Other", name: "Other", count: 5 },
    ]);
  });

  it("counts the types of one family", () => {
    expect(typeFacets(items, "Effect")).toEqual([
      { id: "text-effect", name: "Text effects", count: 2 },
      { id: "background", name: "Backgrounds", count: 1 },
      { id: "motion", name: "Motion", count: 1 },
    ]);
  });

  it("offers only the four interactions, and only those in view", () => {
    expect(interactionFacets(items).map((x) => [x.id, x.count])).toEqual([
      ["hover", 2],
      ["click", 1],
      ["scroll", 1],
    ]);
  });
});

describe("resolveFilter", () => {
  it("selects Effects when a family is required and none is asked", () => {
    expect(resolveFilter(NO_FILTER, items, "required").family).toBe(DEFAULT_FAMILY);
  });

  it("selects the largest family when Effects has no items", () => {
    const noEffects = items.filter((i) => !["background", "text-effect", "motion"].includes(i.type));
    expect(resolveFilter(NO_FILTER, noEffects, "required").family).toBe("Input");
  });

  it("keeps All when a family is optional", () => {
    expect(resolveFilter(NO_FILTER, items, "optional")).toEqual(NO_FILTER);
  });

  it("falls back from a family with no items in view", () => {
    const asked = { ...NO_FILTER, family: "AI" };
    expect(resolveFilter(asked, items, "required").family).toBe("Effect");
    expect(resolveFilter(asked, items, "optional").family).toBeNull();
  });

  it("drops a type from another family", () => {
    expect(resolveFilter({ family: "Input", type: "hero", interaction: null }, items, "required")).toEqual({
      family: "Input",
      type: null,
      interaction: null,
    });
  });

  it("drops an interaction with no items in the family and type in view", () => {
    const asked = { family: "Input", type: "input", interaction: "hover" };
    expect(resolveFilter(asked, items, "optional").interaction).toBeNull();
    expect(resolveFilter({ ...asked, type: "button" }, items, "optional").interaction).toBe("hover");
  });

  it("ignores family and type where the view has no family row", () => {
    expect(resolveFilter({ family: "Input", type: "button", interaction: "hover" }, items, "none")).toEqual({
      family: null,
      type: null,
      interaction: "hover",
    });
  });

  it("has no family on an empty view", () => {
    expect(resolveFilter(NO_FILTER, [], "required")).toEqual(NO_FILTER);
  });
});

describe("applyFilter", () => {
  it("narrows by family, then type, then interaction", () => {
    expect(applyFilter(items, { family: "Input", type: null, interaction: null })).toHaveLength(3);
    expect(applyFilter(items, { family: "Input", type: "button", interaction: null })).toHaveLength(2);
    expect(applyFilter(items, { family: "Input", type: "button", interaction: "click" })).toHaveLength(1);
    expect(applyFilter(items, NO_FILTER)).toHaveLength(items.length);
  });

  it("counts a renamed type under its new id", () => {
    expect(applyFilter([item("modal")], { family: "Overlay", type: "dialog", interaction: null })).toHaveLength(1);
  });
});

describe("the query string", () => {
  it("round-trips a filter", () => {
    const f = { family: "Input", type: "button", interaction: "hover" };
    expect(filterSearch(f, "required")).toBe("?family=input&type=button&interaction=hover");
    expect(parseFilter(filterSearch(f, "required"))).toEqual(f);
  });

  it("leaves the default family out where one is required", () => {
    expect(filterSearch({ ...NO_FILTER, family: "Effect" }, "required")).toBe("");
    expect(filterSearch({ ...NO_FILTER, family: "Effect" }, "optional")).toBe("?family=effect");
    expect(filterSearch({ family: "Effect", type: "motion", interaction: null }, "required")).toBe(
      "?family=effect&type=motion",
    );
  });

  it("reads the family from a type alone, and follows a renamed type", () => {
    expect(parseFilter("?type=modal")).toEqual({ family: "Overlay", type: "dialog", interaction: null });
  });

  it("ignores what it does not know", () => {
    expect(parseFilter("?family=nope&type=nope")).toEqual(NO_FILTER);
    expect(parseFilter("")).toEqual(NO_FILTER);
  });
});
