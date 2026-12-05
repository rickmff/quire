import type { Bookmark, Collection, Library } from "./store";
import { DEFAULT_COLLECTION_ICON, isCollectionIcon } from "./collectionIcons";

const MAX_BOOKMARKS = 20_000;
const MAX_COLLECTIONS = 2_000;

const text = (v: unknown, max: number) => (typeof v === "string" && v.length <= max ? v : undefined);
const count = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const texts = (v: unknown, max: number) =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.length <= max).slice(0, 200) : [];

export function webUrl(v: unknown): string | undefined {
  const raw = text(v, 2000);
  if (!raw) return undefined;
  try {
    const u = new URL(raw);
    return u.protocol === "https:" || u.protocol === "http:" ? raw : undefined;
  } catch {
    return undefined;
  }
}

function cleanBookmark(v: unknown): Bookmark | null {
  if (!v || typeof v !== "object") return null;
  const b = v as Record<string, unknown>;
  const id = text(b.id, 200);
  const url = webUrl(b.url);
  const title = text(b.title, 500);
  if (!id || !url || !title) return null;
  const image = text(b.image, 2000);
  const dependencies = texts(b.dependencies, 214);
  return {
    id,
    url,
    title,
    library: text(b.library, 200) ?? "",
    tags: texts(b.tags, 100),
    collectionId: text(b.collectionId, 200) ?? null,
    createdAt: count(b.createdAt),
    ...(text(b.description, 2000) ? { description: text(b.description, 2000) } : {}),
    ...(image && (webUrl(image) || image.startsWith("/")) ? { image } : {}),
    ...(text(b.install, 500) ? { install: text(b.install, 500) } : {}),
    ...(text(b.note, 5000) ? { note: text(b.note, 5000) } : {}),
    ...(text(b.type, 100) ? { type: text(b.type, 100) } : {}),
    ...(text(b.category, 200) ? { category: text(b.category, 200) } : {}),
    ...(text(b.registry, 2000) ? { registry: text(b.registry, 2000) } : {}),
    ...(dependencies.length ? { dependencies } : {}),
    ...(text(b.ref, 300) ? { ref: text(b.ref, 300) } : {}),
  };
}

function cleanCollection(v: unknown): Collection | null {
  if (!v || typeof v !== "object") return null;
  const c = v as Record<string, unknown>;
  const id = text(c.id, 200);
  const name = text(c.name, 200);
  if (!id || !name) return null;
  const icon = isCollectionIcon(c.icon) && c.icon !== DEFAULT_COLLECTION_ICON ? c.icon : undefined;
  return { id, name, ...(icon ? { icon } : {}), createdAt: count(c.createdAt) };
}

const kept = <T>(list: unknown[], clean: (v: unknown) => T | null, max: number) =>
  list.slice(0, max).flatMap((v) => clean(v) ?? []);

export function cleanLibrary(v: unknown): Library | null {
  if (!v || typeof v !== "object") return null;
  const l = v as Record<string, unknown>;
  if (!Array.isArray(l.bookmarks)) return null;
  return {
    version: 1,
    bookmarks: kept(l.bookmarks, cleanBookmark, MAX_BOOKMARKS),
    collections: kept(Array.isArray(l.collections) ? l.collections : [], cleanCollection, MAX_COLLECTIONS),
    ...(l.mode === "curated" || l.mode === "scratch" ? { mode: l.mode } : {}),
    ...(Array.isArray(l.sources) ? { sources: texts(l.sources, 200) } : {}),
    ...(Array.isArray(l.siteOrder) ? { siteOrder: texts(l.siteOrder, 200) } : {}),
  };
}
