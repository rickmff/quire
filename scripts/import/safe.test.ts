import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { inside, npmPackage } from "./safe.ts";

describe("inside", () => {
  const base = resolve("stage/app-x/src");

  it("keeps a path that stays under the base", () => {
    expect(inside(base, "components/ui/button.tsx")).toBe(join(base, "components/ui/button.tsx"));
    expect(inside(base, "a/../b.ts")).toBe(join(base, "b.ts"));
  });

  it("refuses a path that leaves the base", () => {
    expect(inside(base, "../../../.git/hooks/pre-commit")).toBeNull();
    expect(inside(base, "/etc/passwd")).toBeNull();
    expect(inside(base, "a/../../b")).toBeNull();
    expect(inside(base, "")).toBeNull();
    expect(inside(base, ".")).toBeNull();
    expect(inside(base, "a\0b")).toBeNull();
  });
});

describe("npmPackage", () => {
  it("accepts registry package names", () => {
    expect(npmPackage("motion")).toBe("motion");
    expect(npmPackage("@radix-ui/react-slot")).toBe("@radix-ui/react-slot");
  });

  it("refuses flags, URLs, git specs and versions", () => {
    for (const bad of [
      "--registry=https://evil.example",
      "https://evil.example/x.tgz",
      "github:evil/x",
      "evil/x",
      "x@latest",
      "file:../x",
      "a b",
      "$(id)",
      "",
      5,
    ])
      expect(npmPackage(bad)).toBeNull();
  });
});
