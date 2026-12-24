import fs from "node:fs";
import path from "node:path";

const [repo, out = "scripts/catalog/registries/bklit.json"] = process.argv.slice(2);
const ROOT = "packages/ui";
const registry = JSON.parse(fs.readFileSync(path.join(repo, "apps/web/public/r/registry.json"), "utf8"));
type File = { path: string; type: string; target?: string };
type Item = {
  name: string;
  type: string;
  files?: File[];
  registryDependencies?: string[];
  meta?: Record<string, unknown>;
};

const full = (p: string) => {
  const f = path.posix.join(ROOT, p);
  if (!fs.existsSync(path.join(repo, f))) throw new Error(`${f} is not in the repository`);
  return f;
};

const all: Item[] = registry.items.filter((i: Item) => i.files?.every((f) => !f.path.startsWith("..")));
const names = new Set(all.map((i) => i.name));
const cards = new Set(
  all.filter((i) => /registry:(component|block)/.test(i.type) && names.has(`${i.name}-example`)).map((i) => i.name),
);
const listed = new Set(all.flatMap((i) => (i.files ?? []).map((f) => f.path)));

function unlisted(starts: string[]) {
  const seen = new Set<string>();
  const queue = [...starts];
  while (queue.length) {
    const at = queue.shift()!;
    const text = fs.readFileSync(path.join(repo, ROOT, at), "utf8");
    for (const m of text.matchAll(/from\s+"(\.\.?\/[^"]+)"/g)) {
      const base = path.posix.normalize(path.posix.join(path.posix.dirname(at), m[1]));
      const hit = [".ts", ".tsx", "/index.ts", "/index.tsx"]
        .map((e) => base + e)
        .find((p) => fs.existsSync(path.join(repo, ROOT, p)));
      if (!hit || listed.has(hit) || seen.has(hit)) continue;
      seen.add(hit);
      queue.push(hit);
    }
  }
  return [...seen].sort();
}

const BARREL = "src/charts/index.ts";
const barrel: Item = {
  name: "charts",
  type: "registry:lib",
  registryDependencies: all.filter((i) => /registry:(component|lib)/.test(i.type)).map((i) => `@bklit/${i.name}`),
  files: [BARREL, ...unlisted([BARREL, ...[...listed].filter((p) => /\.tsx?$/.test(p))])].map((p) => ({
    path: full(p),
    type: "registry:lib",
    target: p.replace(/^src\/charts\//, "components/charts/").replace(/^src\//, "components/"),
  })),
};

const items = all.map((i): Item => {
  if (i.type === "registry:example")
    return {
      ...i,
      registryDependencies: [...(i.registryDependencies ?? []), "@bklit/charts"],
      files: (i.files ?? [])
        .filter((f) => !f.path.endsWith("-index.ts"))
        .map((f) => ({ ...f, path: full(f.path), target: `examples/${path.posix.basename(f.path)}` })),
    };
  const files = (i.files ?? []).filter((f) => !f.path.endsWith("-index.ts")).map((f) => ({ ...f, path: full(f.path) }));
  if (cards.has(i.name))
    return {
      ...i,
      files,
      meta: {
        ...i.meta,
        type: "chart",
        ...(i.type === "registry:block" ? { docs: `${registry.homepage}/blocks` } : {}),
      },
    };
  return { ...i, type: "registry:lib", files };
});

fs.writeFileSync(
  out,
  JSON.stringify(
    {
      $schema: "https://ui.shadcn.com/schema/registry.json",
      name: "bklit",
      homepage: registry.homepage,
      items: [...items, barrel],
    },
    null,
    2,
  ) + "\n",
);
console.log(`${items.length + 1} items, ${cards.size} cards`);
