import { canonicalType } from "@/lib/types";

export type View = "starred" | null | string;
export const typeView = (v: View) => (typeof v === "string" && v.startsWith("type:") ? v.slice(5) : null);
export const siteView = (v: View) => (typeof v === "string" && v.startsWith("site:") ? v.slice(5) : null);
export const PAGES = new Set(["starred", "libraries", "sites", "agents"]);
export const isGallery = (v: View) =>
  v === "starred" || v === "libraries" || typeView(v) !== null || siteView(v) !== null;
export function viewPath(v: View): string {
  const seg = (...p: string[]) => ["/app", ...p.map(encodeURIComponent)].join("/");
  if (v === null || v === "starred" || v === "all" || v === "library") return "/app";
  if (v === "libraries") return seg("all-libraries");
  if (v === "sites" || v === "agents") return seg(v);
  const t = typeView(v);
  if (t) return seg("types", t);
  const site = siteView(v);
  if (site) return seg("all-libraries", site);
  return seg("collections", v);
}
export function pathView(path: string): View {
  const [root, a] = path.split("/").filter(Boolean).slice(1).map(decodeURIComponent);
  if (root === "all-libraries") return a ? `site:${a}` : "libraries";
  if (root === "sites" || root === "agents") return root;
  if (root === "types" && a) return `type:${canonicalType(a)}`;
  if (root === "collections" && a) return a;
  return "starred";
}
export const siteKey = (i: { library: string; site?: string }) =>
  i.library !== "mine" ? i.library : `mine-${(i.site ?? "mine").toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
