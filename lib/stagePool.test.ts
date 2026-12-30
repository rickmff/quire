import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { patchEntry } from "../stage/pool-patch.mjs";

const root = join(__dirname, "../public/stage");
const entries = readdirSync(root, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .flatMap((d) =>
    readdirSync(join(root, d.name, "assets"))
      .filter((f) => /^index-.*\.js$/.test(f))
      .map((f) => join(root, d.name, "assets", f)),
  );

describe("stage entries", () => {
  it("every library's stage can swap its demo in place", () => {
    expect(entries.length).toBeGreaterThan(0);
    for (const file of entries) {
      const code = readFileSync(file, "utf8");
      expect(code, file).toContain("__quirePool=1");
      expect(code, file).toContain("source!==`quire-pool`");
      expect(patchEntry(code)).toBe(code);
    }
  });
});
