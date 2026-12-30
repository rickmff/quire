import fs from "node:fs";
import path from "node:path";
import { build } from "esbuild";
import ts from "typescript";

const [repo, out = "scripts/catalog/registries/kumo.json", demoDir = "stage/custom/kumo"] = process.argv.slice(2);
const DOCS = "packages/kumo-docs-astro/src";
const LIB = "packages/kumo/src";
const SITE = "https://kumo-ui.com";
const SKIP = new Set(["cloudflare-logo", "code-highlighted", "colors", "index", "maps", "artifacts"]);
const TYPES: Record<string, string> = {
  "button-group": "button",
  "clipboard-text": "button",
  "inline-copy-text": "button",
  "command-palette": "command",
  "date-picker": "picker",
  "date-range-picker": "picker",
  dropdown: "menu",
  "layer-card": "card",
  "layer-dialog": "dialog",
  meter: "progress",
  grid: "other",
  link: "other",
  text: "other",
  toolbar: "other",
  "skeleton-line": "loader",
  "table-of-contents": "toc",
  "delete-resource": "dialog",
  "resource-list": "table",
  "page-header": "navbar",
  timeseries: "chart",
  custom: "chart",
  sankey: "chart",
};
const EXTERNAL = [
  "react",
  "react-dom",
  "react/*",
  "@cloudflare/kumo",
  "@cloudflare/kumo/*",
  "@phosphor-icons/react",
  "echarts",
  "echarts/*",
];

const abs = (p: string) => path.join(repo, p);
const read = (p: string) => fs.readFileSync(abs(p), "utf8");

type Page = {
  kind: string;
  slug: string;
  title: string;
  description: string;
  source: string;
  demo: string;
  from: string;
};

function frontMatter(text: string) {
  const fm: Record<string, string> = {};
  const block = text.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
  for (const m of block.matchAll(/^(\w+):\s*"?(.*?)"?\s*$/gm)) fm[m[1]] = m[2];
  return fm;
}

function demoOf(text: string, dir: string) {
  const demo = text.match(/<ComponentExample[^>]*\bdemo="(\w+)"/)?.[1] ?? text.match(/<(\w+Demo)\b[^>]*client:/)?.[1];
  if (!demo) return null;
  for (const m of text.matchAll(/import\s*\{([^}]*)\}\s*from\s*["']([^"']+)["']/g))
    if (m[1].split(",").some((n) => n.trim() === demo))
      return { demo, from: m[2].startsWith(".") ? path.posix.join(dir, m[2]) : m[2] };
  return null;
}

function pages(): Page[] {
  const list: Page[] = [];
  for (const kind of ["components", "blocks", "charts"]) {
    const dir = `${DOCS}/pages/${kind}`;
    for (const file of fs.readdirSync(abs(dir)).sort()) {
      const slug = file.replace(/\.(mdx|astro)$/, "");
      if (SKIP.has(slug) || file === slug) continue;
      const text = read(`${dir}/${file}`);
      const fm = frontMatter(text);
      const title = fm.title ?? text.match(/\btitle="([^"]+)"/)?.[1];
      const description = fm.description ?? text.match(/\bdescription="([^"]+)"/)?.[1] ?? "";
      const hit = demoOf(text, dir);
      if (!title || !hit) {
        console.warn(`${kind}/${slug}: no title or demo`);
        continue;
      }
      const source = fm.sourceFile ?? (kind === "charts" ? "components/chart" : "");
      list.push({ kind, slug, title, description, source, ...hit });
    }
  }
  return list;
}

function walk(dir: string): string[] {
  if (!fs.existsSync(abs(dir))) return [];
  return fs.readdirSync(abs(dir), { withFileTypes: true }).flatMap((e) => {
    const p = path.posix.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
}

function sourceFiles(page: Page) {
  const bases =
    page.kind === "blocks"
      ? [`${LIB}/blocks/${page.slug}`, `${DOCS}/components/kumo/${page.slug}`]
      : [`${LIB}/${page.source}`, ...walk(`${LIB}/components`).filter((p) => p.endsWith(`/${page.slug}.tsx`))];
  const base =
    bases.find((b) => fs.existsSync(abs(b)) || fs.existsSync(abs(b + ".tsx")))?.replace(/\.tsx$/, "") ?? bases[0];
  const files = fs.existsSync(abs(base + ".tsx")) ? [base + ".tsx"] : walk(base);
  const main = path.posix.basename(base);
  const rank = (p: string) =>
    /^(index|EChart|TimeseriesChart|SankeyChart)$/.test(path.posix.parse(p).name) || path.posix.parse(p).name === main
      ? 0
      : 1;
  return files
    .filter((p) => /\.(tsx?|css)$/.test(p) && !/\.(test|stories|spec)\.tsx?$/.test(p))
    .sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

function unused(code: string) {
  const file = "demo.tsx";
  const options = { noUnusedLocals: true, noResolve: true, noLib: true, jsx: ts.JsxEmit.Preserve, types: [] };
  const host = ts.createCompilerHost(options);
  const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  host.getSourceFile = (name) => (name === file ? source : undefined);
  const program = ts.createProgram([file], options, host);
  const starts = new Set(
    program
      .getSemanticDiagnostics(source)
      .filter((d) => d.code === 6133 || d.code === 6192 || d.code === 6196)
      .map((d) => d.start!),
  );
  return { source, starts };
}

function prune(code: string): string {
  const { source, starts } = unused(code);
  const edits: { from: number; to: number; text: string }[] = [];
  for (const st of source.statements) {
    if (ts.isImportDeclaration(st) && st.importClause) {
      if (starts.has(st.getStart())) {
        edits.push({ from: st.getFullStart(), to: st.getEnd(), text: "" });
        continue;
      }
      const clause = st.importClause;
      const named = clause.namedBindings && ts.isNamedImports(clause.namedBindings) ? clause.namedBindings : null;
      const keepDefault = clause.name && !starts.has(clause.name.getStart()) ? clause.name.text : null;
      const keepNamed =
        named?.elements
          .filter((e) => !starts.has(e.getStart()) && !starts.has(e.name.getStart()))
          .map((e) => e.getText()) ?? [];
      const ns =
        clause.namedBindings && ts.isNamespaceImport(clause.namedBindings) ? clause.namedBindings.getText() : null;
      if (keepDefault === (clause.name?.text ?? null) && keepNamed.length === (named?.elements.length ?? 0)) continue;
      const parts = [keepDefault, ns, keepNamed.length ? `{ ${keepNamed.join(", ")} }` : null].filter(Boolean);
      const text = parts.length ? `import ${parts.join(", ")} from ${st.moduleSpecifier.getText()};` : "";
      edits.push({ from: st.getStart(), to: st.getEnd(), text });
    } else if (ts.isVariableStatement(st)) {
      const decls = st.declarationList.declarations;
      if (decls.every((d) => starts.has(d.name.getStart())))
        edits.push({ from: st.getFullStart(), to: st.getEnd(), text: "" });
    } else if (ts.isFunctionDeclaration(st) && st.name && starts.has(st.name.getStart())) {
      edits.push({ from: st.getFullStart(), to: st.getEnd(), text: "" });
    }
  }
  if (!edits.length) return code;
  let out = code;
  for (const e of edits.sort((a, b) => b.from - a.from)) out = out.slice(0, e.from) + e.text + out.slice(e.to);
  return prune(out);
}

async function demo(page: Page) {
  const entry = page.from.replace(/^~\//, `${DOCS}/`);
  const target = [entry, entry + ".tsx", entry + ".ts"].find(
    (p) => fs.existsSync(abs(p)) && fs.statSync(abs(p)).isFile(),
  );
  if (!target) throw new Error(`${page.slug}: no demo file ${page.from}`);
  const result = await build({
    stdin: {
      contents: `export { ${page.demo} as default } from ${JSON.stringify(abs(target))};`,
      resolveDir: repo,
      loader: "ts",
    },
    bundle: true,
    write: false,
    format: "esm",
    jsx: "preserve",
    treeShaking: true,
    legalComments: "none",
    external: EXTERNAL,
    alias: { "~": abs(DOCS) },
    logLevel: "silent",
  });
  const code = prune(result.outputFiles[0].text.replace(/^\/\/ .*\n/gm, ""));
  return `import "@cloudflare/kumo/styles/standalone";\n${code.replace(
    /^export \{\s*(\w+) as default\s*\};?\s*$/m,
    `document.documentElement.dataset.mode = document.documentElement.classList.contains("dark") ? "dark" : "light";\nexport default $1;\n`,
  )}`;
}

const items: object[] = [];
fs.mkdirSync(demoDir, { recursive: true });
for (const page of pages()) {
  const files = sourceFiles(page);
  if (!files.length) {
    console.warn(`${page.slug}: no source files`);
    continue;
  }
  const name = page.kind === "charts" ? `${page.slug}-chart`.replace("custom-chart", "pie-chart") : page.slug;
  try {
    fs.writeFileSync(path.join(demoDir, `${name}.tsx`), await demo(page));
  } catch (e) {
    console.warn(String(e));
    continue;
  }
  const type = TYPES[page.slug];
  items.push({
    name,
    type: page.kind === "blocks" ? "registry:block" : "registry:ui",
    title: page.title,
    description: page.description,
    dependencies: ["@cloudflare/kumo", "@phosphor-icons/react", ...(page.kind === "charts" ? ["echarts"] : [])],
    meta: { docs: `${SITE}/${page.kind}/${page.slug}`, ...(type ? { type } : {}) },
    files: files.map((p, n) => ({
      path: p,
      type: p.endsWith(".css") ? "registry:style" : n === 0 ? "registry:ui" : "registry:lib",
    })),
  });
}
fs.writeFileSync(
  out,
  JSON.stringify(
    { $schema: "https://ui.shadcn.com/schema/registry.json", name: "kumo", homepage: SITE, items },
    null,
    2,
  ) + "\n",
);
console.log(items.length, "items");
