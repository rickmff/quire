export const COLLECTION_ICONS = [
  { id: "folder", name: "Folder" },
  { id: "bookmark", name: "Bookmark" },
  { id: "heart", name: "Heart" },
  { id: "sparkles", name: "Sparkles" },
  { id: "zap", name: "Lightning" },
  { id: "flame", name: "Flame" },
  { id: "layers", name: "Layers" },
  { id: "box", name: "Box" },
  { id: "palette", name: "Palette" },
  { id: "brush", name: "Brush" },
  { id: "code", name: "Code" },
  { id: "layout", name: "Layout" },
  { id: "type", name: "Type" },
  { id: "image", name: "Image" },
  { id: "pointer", name: "Pointer" },
  { id: "rocket", name: "Rocket" },
  { id: "lightbulb", name: "Light bulb" },
  { id: "gem", name: "Gem" },
] as const;

export type CollectionIconId = (typeof COLLECTION_ICONS)[number]["id"];

export const DEFAULT_COLLECTION_ICON: CollectionIconId = "folder";

const IDS = new Set<string>(COLLECTION_ICONS.map((i) => i.id));

export const isCollectionIcon = (v: unknown): v is CollectionIconId => typeof v === "string" && IDS.has(v);

export const collectionIcon = (v: unknown): CollectionIconId => (isCollectionIcon(v) ? v : DEFAULT_COLLECTION_ICON);

export const iconName = (id: CollectionIconId) => COLLECTION_ICONS.find((i) => i.id === id)?.name ?? "Folder";
