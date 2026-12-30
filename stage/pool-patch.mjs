import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const MARK = "__quirePool";

function one(re, s, what) {
  const all = [...s.matchAll(new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g"))];
  if (all.length !== 1) throw new Error(`${what}: ${all.length} matches`);
  return all[0];
}

export function patchEntry(s) {
  if (s.includes(MARK)) return s;
  const win = one(/(\w+)\.__remount=/, s, "window")[1];
  const map = one(/(\w+)&&(\w+)\[`\$\{(\w+)\}~\$\{\1\}`\]\|\|\2\[\3\]/, s, "demos");
  const demos = map[2];
  const cName = map[3];
  const render = one(
    /(\w+)=e=>(\(0,\w+\.createRoot\)|\w+\.createRoot)\(document\.getElementById\(`root`\)\)\.render\(/,
    s,
    "render",
  );
  const pickName = `(e=>${one(/\.then\(e=>\w+\((.+?)\),e=>\{\w+\.__errors/, s, "pick")[1]})`;
  const props = one(/\.\.\.(\w+)\[(\w+)\]\?\?\{\}/, s, "props");
  if (props[2] !== cName) throw new Error("props key");
  const q = one(/JSON\.parse\((\w+)\.get\(`p`\)\|\|`\{\}`\)/, s, "picked");
  let out = s;
  out = out.replace(props[0], `...${props[1]}[${win}.__c??${cName}]??{}`);
  out = out.replace(q[0], `JSON.parse(${win}.__p??(${q[1]}.get(\`p\`)||\`{}\`))`);
  out = out.replace(
    render[0],
    `${render[1]}=e=>(${win}.__root?.unmount(),${win}.__root=${render[2]}(document.getElementById(\`root\`))).render(`,
  );
  const swap =
    `${win}.${MARK}=1;` +
    `addEventListener(\`message\`,e=>{let d=e.data;if(e.source!==parent||d?.source!==\`quire-pool\`)return;` +
    `if(!d.c){${win}.__c=void 0,${win}.__ready=!1,${render[1]}(null);return}` +
    `let O=k=>typeof k==\`string\`&&Object.hasOwn(${demos},k)?${demos}[k]:void 0,L=d.v&&O(\`\${d.c}~\${d.v}\`)||O(d.c);` +
    `if(!L){parent.postMessage({source:\`quire-stage\`,event:\`missing\`},\`*\`);return}` +
    `L().then(m=>{${win}.__c=d.c,${win}.__p=d.p??"{}",${win}.__ready=!1,${render[1]}(${pickName}(m))},` +
    `()=>parent.postMessage({source:\`quire-stage\`,event:\`missing\`},\`*\`))});` +
    `parent!==window&&parent.postMessage({source:\`quire-stage\`,event:\`pool\`},\`*\`);`;
  const at = out.lastIndexOf("export{");
  out = at < 0 ? out + ";" + swap : out.slice(0, at) + swap + out.slice(at);
  return out;
}

if (process.argv[1]?.endsWith("pool-patch.mjs")) {
  const root = join(process.argv[2] ?? "..", "public/stage");
  for (const lib of readdirSync(root)) {
    let dir;
    try {
      dir = readdirSync(join(root, lib, "assets"));
    } catch {
      continue;
    }
    for (const f of dir.filter((f) => /^index-.*\.js$/.test(f))) {
      const p = join(root, lib, "assets", f);
      writeFileSync(p, patchEntry(readFileSync(p, "utf8")));
      console.log(`${lib}: ${f}`);
    }
  }
}
