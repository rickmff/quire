import fs from "node:fs";
import path from "node:path";

const [repo, out = "scripts/catalog/registries/designme.json"] = process.argv.slice(2);
const SRC = "packages/react/src";
const index = JSON.parse(fs.readFileSync(path.join(repo, "r/index.json"), "utf8"));
const abs = (p: string) => path.join(repo, p);

function closure(start: string) {
  const seen = new Set<string>([start]);
  const queue = [start];
  while (queue.length) {
    const at = queue.shift();
    if (!/\.(t|j)sx?$/.test(at)) continue;
    const text = fs.readFileSync(abs(at), "utf8");
    for (const m of text.matchAll(/(?:from|import)\s+'(\.[^']+)'/g)) {
      const base = path.posix.normalize(path.posix.join(path.posix.dirname(at), m[1]));
      const hit = [base, base + ".ts", base + ".tsx", base + "/index.ts"].find(
        (p) => fs.existsSync(abs(p)) && fs.statSync(abs(p)).isFile(),
      );
      if (!hit) throw new Error(`${at}: cannot resolve ${m[1]}`);
      if (seen.has(hit)) continue;
      seen.add(hit);
      queue.push(hit);
    }
  }
  return [...seen];
}

const fileOf = (p: string, type: string) => ({ path: p, type: p.endsWith(".css") ? "registry:style" : type });
const items: object[] = [];
for (const it of index.items as { name: string; title: string; description: string; section: string }[]) {
  const dir = `${SRC}/components/${it.name}`;
  const tsx = fs.readdirSync(abs(dir)).find((f: string) => /^[A-Z].*\.tsx$/.test(f));
  const main = `${dir}/${tsx}`;
  const comp = closure(main);
  items.push({
    name: it.name,
    type: "registry:ui",
    title: it.title,
    description: it.description,
    category: it.section,
    dependencies: ["react"],
    files: [main, ...comp.filter((p) => p !== main).sort()].map((p) =>
      fileOf(p, p === main ? "registry:ui" : "registry:lib"),
    ),
  });
  const ex = `${SRC}/examples/${it.name}.tsx`;
  if (fs.existsSync(abs(ex)))
    items.push({
      name: `${it.name}-demo`,
      type: "registry:example",
      files: [
        ex,
        ...closure(ex)
          .filter((p) => p !== ex)
          .sort(),
      ].map((p) => fileOf(p, p === ex ? "registry:example" : "registry:lib")),
    });
}
fs.writeFileSync(
  out,
  JSON.stringify(
    { $schema: "https://ui.shadcn.com/schema/registry.json", name: "designme", homepage: index.homepage, items },
    null,
    2,
  ) + "\n",
);
console.log(items.length, "items");
