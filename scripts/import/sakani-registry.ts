import fs from "node:fs";
import path from "node:path";

type Page = {
  slug: string;
  kind: "components" | "blocks";
  title: string;
  description: string;
  uses: string[];
  type?: string;
};

const [
  repo,
  pagesFile = "scripts/catalog/registries/sakani-pages.json",
  out = "scripts/catalog/registries/sakani.json",
] = process.argv.slice(2);
const pages: Page[] = JSON.parse(fs.readFileSync(pagesFile, "utf8"));
const abs = (p: string) => path.join(repo, p);

function walk(dir: string): string[] {
  return fs.readdirSync(abs(dir), { withFileTypes: true }).flatMap((e) => {
    const p = path.posix.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
}

const CODE = /\.(tsx?|css)$/;
const sources = [...walk("src/components"), ...walk("src/blocks")].filter(
  (p) => /\.tsx?$/.test(p) && !/\.(stories|test)\.tsx?$/.test(p),
);
const definedIn = new Map<string, string>();
for (const p of sources) {
  const text = fs.readFileSync(abs(p), "utf8");
  for (const m of text.matchAll(/^export\s+(?:default\s+)?(?:function|const|class)\s+([A-Z]\w*)/gm))
    if (!definedIn.has(m[1])) definedIn.set(m[1], p);
}

function closure(start: string) {
  const seen = new Set<string>([start]);
  const queue = [start];
  while (queue.length) {
    const at = queue.shift()!;
    if (!/\.tsx?$/.test(at)) continue;
    const text = fs.readFileSync(abs(at), "utf8");
    for (const m of text.matchAll(/(?:from|import)\s+['"](\.[^'"]+)['"]/g)) {
      const base = path.posix.normalize(path.posix.join(path.posix.dirname(at), m[1]));
      const hit = [base, base + ".ts", base + ".tsx", base + "/index.ts", base + "/index.tsx"].find(
        (p) => fs.existsSync(abs(p)) && fs.statSync(abs(p)).isFile(),
      );
      if (!hit || seen.has(hit) || !CODE.test(hit)) continue;
      seen.add(hit);
      queue.push(hit);
    }
  }
  return [...seen];
}

const fileOf = (p: string, main: boolean) => ({
  path: p,
  type: p.endsWith(".css") ? "registry:style" : main ? "registry:ui" : "registry:lib",
});
const names = new Set<string>();
const items: object[] = [];
for (const page of pages) {
  const mains = [...new Set(page.uses.map((u) => definedIn.get(u)).filter((p): p is string => Boolean(p)))];
  if (!mains.length) {
    console.warn(`${page.slug}: no source for ${page.uses.join(", ")}`);
    continue;
  }
  const files = new Set<string>(mains);
  for (const m of mains) for (const p of closure(m)) files.add(p);
  const name = page.kind === "blocks" && names.has(page.slug) ? `${page.slug}-block` : page.slug;
  names.add(name);
  items.push({
    name,
    type: page.kind === "blocks" ? "registry:block" : "registry:ui",
    title: page.title,
    description: page.description,
    dependencies: ["@sakaniui/react"],
    meta: {
      docs: `https://www.sakaniui.com/docs/${page.kind}/${page.slug}`,
      ...(page.type ? { type: page.type } : {}),
    },
    files: [...mains, ...[...files].filter((p) => !mains.includes(p)).sort()].map((p) => fileOf(p, mains.includes(p))),
  });
}
fs.writeFileSync(
  out,
  JSON.stringify(
    {
      $schema: "https://ui.shadcn.com/schema/registry.json",
      name: "sakani",
      homepage: "https://www.sakaniui.com",
      items,
    },
    null,
    2,
  ) + "\n",
);
console.log(items.length, "items");
