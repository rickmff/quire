import { groupLabel } from "@/lib/groups";
import { OTHER, TYPES, typeById } from "@/lib/types";

export type Filter = { family: string | null; type: string | null; interaction: string | null };
export type FilterMode = "required" | "optional" | "none";
export type Facet = { id: string; name: string; count: number };
type Item = { type: string; triggers: string[] };

export const DEFAULT_FAMILY = "Effect";
export const ADDRESS_CHANGED = "quire:address";
export const NO_FILTER: Filter = { family: null, type: null, interaction: null };
export const INTERACTIONS = [
  { id: "hover", name: "Hover" },
  { id: "click", name: "Click" },
  { id: "scroll", name: "Scroll" },
  { id: "drag", name: "Drag" },
];

const tally = (keys: string[]) => {
  const m = new Map<string, number>();
  for (const k of keys) m.set(k, (m.get(k) ?? 0) + 1);
  return m;
};

const byCount = (a: Facet, b: Facet) => b.count - a.count || a.name.localeCompare(b.name);

export function familyFacets(items: Item[]): Facet[] {
  return [...tally(items.map((i) => typeById(i.type).family))]
    .map(([id, count]) => ({ id, name: groupLabel(id), count }))
    .sort((a, b) => Number(a.id === OTHER.family) - Number(b.id === OTHER.family) || byCount(a, b));
}

export function typeFacets(items: Item[], family: string): Facet[] {
  const inFamily = items.map((i) => typeById(i.type)).filter((t) => t.family === family);
  return [...tally(inFamily.map((t) => t.id))]
    .map(([id, count]) => ({ id, name: groupLabel(`${family}/${id}`), count }))
    .sort(byCount);
}

export function interactionFacets(items: Item[]): Facet[] {
  const counts = tally(items.flatMap((i) => i.triggers));
  return INTERACTIONS.filter((x) => counts.has(x.id)).map((x) => ({ ...x, count: counts.get(x.id)! }));
}

const inFamilyAndType = <T extends Item>(items: T[], family: string | null, type: string | null) =>
  items.filter((i) => {
    const t = typeById(i.type);
    return (!family || t.family === family) && (!type || t.id === type);
  });

export function resolveFilter(raw: Filter, items: Item[], mode: FilterMode): Filter {
  let family: string | null = null;
  let type: string | null = null;
  if (mode !== "none") {
    const families = familyFacets(items);
    const has = (id: string | null) => families.some((f) => f.id === id);
    if (has(raw.family)) family = raw.family;
    else if (mode === "required") family = has(DEFAULT_FAMILY) ? DEFAULT_FAMILY : (families[0]?.id ?? null);
    if (family && family === raw.family && typeFacets(items, family).some((t) => t.id === raw.type)) type = raw.type;
  }
  const interaction = interactionFacets(inFamilyAndType(items, family, type)).some((x) => x.id === raw.interaction)
    ? raw.interaction
    : null;
  return { family, type, interaction };
}

export function applyFilter<T extends Item>(items: T[], filter: Filter): T[] {
  const { interaction } = filter;
  const list = inFamilyAndType(items, filter.family, filter.type);
  return interaction ? list.filter((i) => i.triggers.includes(interaction)) : list;
}

export const familySlug = (family: string) => family.toLowerCase();
const FAMILY_BY_SLUG = new Map([...TYPES, OTHER].map((t) => [familySlug(t.family), t.family]));

export function parseFilter(search: string): Filter {
  const q = new URLSearchParams(search);
  const asked = q.get("type");
  const typed = asked ? typeById(asked) : null;
  const type = typed && (typed !== OTHER || asked === OTHER.id) ? typed : null;
  const family = FAMILY_BY_SLUG.get(q.get("family") ?? "") ?? type?.family ?? null;
  return { family, type: type?.id ?? null, interaction: q.get("interaction") };
}

export function filterSearch(filter: Filter, mode: FilterMode): string {
  const q = new URLSearchParams();
  if (filter.family && (filter.type || !(mode === "required" && filter.family === DEFAULT_FAMILY)))
    q.set("family", familySlug(filter.family));
  if (filter.type) q.set("type", filter.type);
  if (filter.interaction) q.set("interaction", filter.interaction);
  const s = q.toString();
  return s ? `?${s}` : "";
}
