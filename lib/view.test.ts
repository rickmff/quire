import { describe, expect, it } from "vitest";
import { isGallery, pathView, siteKey, siteView, typeView, viewPath } from "./view";

describe("viewPath and pathView", () => {
  it.each([
    ["starred", "/app"],
    ["libraries", "/app/all-libraries"],
    ["site:magicui", "/app/all-libraries/magicui"],
    ["sites", "/app/sites"],
    ["agents", "/app/agents"],
    ["type:button", "/app/types/button"],
    ["col123", "/app/collections/col123"],
  ])("maps %s to %s and back", (view, path) => {
    expect(viewPath(view)).toBe(path);
    expect(pathView(path)).toBe(view);
  });

  it("sends the old Saved views to Starred", () => {
    expect(viewPath("all")).toBe("/app");
    expect(viewPath("library")).toBe("/app");
    expect(viewPath(null)).toBe("/app");
  });

  it("reads an old group path as its library", () => {
    expect(pathView("/app/all-libraries/magicui/effect")).toBe("site:magicui");
  });

  it("encodes ids that need it", () => {
    expect(viewPath("my list")).toBe("/app/collections/my%20list");
    expect(pathView("/app/collections/my%20list")).toBe("my list");
  });

  it("falls back to Starred for unknown paths", () => {
    expect(pathView("/app/nowhere")).toBe("starred");
    expect(pathView("/app/types")).toBe("starred");
  });
});

describe("view parts", () => {
  it("reads the type and site of a view", () => {
    expect(typeView("type:card")).toBe("card");
    expect(typeView("starred")).toBeNull();
    expect(siteView("site:magicui")).toBe("magicui");
  });

  it("knows which views are galleries", () => {
    expect(isGallery("starred")).toBe(true);
    expect(isGallery("libraries")).toBe(true);
    expect(isGallery("type:card")).toBe(true);
    expect(isGallery("site:magicui")).toBe(true);
    expect(isGallery("sites")).toBe(false);
    expect(isGallery("col123")).toBe(false);
  });

  it("groups links the user added by the site they came from", () => {
    expect(siteKey({ library: "magicui" })).toBe("magicui");
    expect(siteKey({ library: "mine", site: "Rare UI" })).toBe("mine-rare-ui");
    expect(siteKey({ library: "mine" })).toBe("mine-mine");
  });
});
