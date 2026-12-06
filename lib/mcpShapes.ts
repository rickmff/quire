import { z } from "zod";
import { libraryName, typeById } from "./catalog";
import type { CatalogComponent } from "./catalog/schema";
import { triggerById } from "./motion";
import { UI_SDK_DOCS, engineName, uiSdkParts } from "./engine";

export const Card = z.object({
  id: z.string(),
  title: z.string(),
  library: z.string(),
  type: z.string(),
  motion: z.array(z.string()).optional(),
  tech: z.array(z.string()).optional(),
  engine: z.string().optional(),
  description: z.string().optional(),
  note: z.string().optional(),
  docs: z.string(),
  install: z.string().optional(),
});

export const Full = Card.extend({
  siteCategory: z.string().optional(),
  dependencies: z.array(z.string()).optional(),
  preview: z.string().optional(),
  liveDemo: z.string().optional(),
  sourceAvailable: z.boolean(),
  rebuildWithUiSdk: z.object({ imports: z.array(z.string()), docs: z.string(), how: z.string() }).optional(),
});

export function card(c: CatalogComponent): z.infer<typeof Card> {
  return {
    id: c.id,
    title: c.title,
    library: libraryName(c),
    type: typeById(c.type).name,
    ...(c.triggers.length ? { motion: c.triggers.map((t) => triggerById(t)?.name ?? t) } : {}),
    ...(c.tech.length ? { tech: c.tech } : {}),
    ...(c.engine ? { engine: engineName(c.engine) } : {}),
    ...(c.description ? { description: c.description } : {}),
    ...(c.note ? { note: c.note } : {}),
    docs: c.docs,
    ...(c.install ? { install: c.install } : {}),
  };
}

export function full(c: CatalogComponent, base: string): z.infer<typeof Full> {
  return {
    ...card(c),
    ...(c.category ? { siteCategory: c.category } : {}),
    ...(c.dependencies?.length ? { dependencies: c.dependencies } : {}),
    ...(c.preview ? { preview: c.preview.startsWith("/") ? `${base}${c.preview}` : c.preview } : {}),
    ...(c.live ? { liveDemo: `${base}${c.live.src}` } : {}),
    sourceAvailable: Boolean(c.item || (c.repo && c.files?.length)),
    ...uiSdk(c),
  };
}

function uiSdk(c: CatalogComponent) {
  const parts = uiSdkParts(c);
  if (!parts.length || c.engine === "ui-sdk") return {};
  return {
    rebuildWithUiSdk: {
      imports: parts.map((p) => `@ui-sdk/react/${p}`),
      docs: UI_SDK_DOCS,
      how: `Keep the look and motion of this reference and take the behavior (focus, keyboard, dismissal, ARIA) from UI SDK${c.engine ? ` instead of ${engineName(c.engine)}` : ""}.`,
    },
  };
}

export const RecommendOut = z.object({
  read: z.object({ types: z.array(z.string()), motion: z.array(z.string()) }),
  groups: z.array(z.object({ type: z.string(), typeId: z.string(), references: z.array(Card) })).optional(),
  references: z.array(Card).optional(),
  motionGuidance: z.string(),
  next: z.string(),
});

export const SearchOut = z.object({
  total: z.number(),
  count: z.number(),
  offset: z.number(),
  has_more: z.boolean(),
  next_offset: z.number().optional(),
  items: z.array(Card),
});

export const ManyOut = z.object({
  items: z.array(Full),
  missing: z.array(z.object({ id: z.string(), hint: z.string() })),
});

export const CollectionOut = z.object({
  name: z.string(),
  items: z.array(Full.extend({ userNote: z.string().optional() })),
  external: z.array(
    z.object({ url: z.string(), title: z.string(), install: z.string().optional(), userNote: z.string().optional() }),
  ),
  missing: z.array(z.object({ id: z.string(), hint: z.string() })),
  next: z.string(),
});

export const SourceOut = z.object({
  id: z.string(),
  title: z.string(),
  library: z.string(),
  readable: z.boolean(),
  from: z.string().optional(),
  notice: z.string().optional(),
  install: z.string().optional(),
  docs: z.string(),
  dependencies: z.array(z.string()).optional(),
  files: z.array(z.object({ path: z.string(), content: z.string(), truncated: z.boolean().optional() })).optional(),
  note: z.string().optional(),
});

export const Count = z.object({ id: z.string(), name: z.string().optional(), count: z.number() });
export const FiltersOut = z.object({
  types: z.array(Count.extend({ family: z.string() })),
  triggers: z.array(Count),
  tech: z.array(Count),
  engines: z.array(Count),
  libraries: z.array(Count),
});

export const LibrariesOut = z.object({
  libraries: z.array(
    z.object({ id: z.string(), name: z.string(), url: z.string(), about: z.string(), components: z.number() }),
  ),
});
