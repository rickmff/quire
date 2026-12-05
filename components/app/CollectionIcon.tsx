import {
  Bookmark,
  Box,
  Brush,
  Code,
  Flame,
  Folder,
  Gem,
  Heart,
  Image,
  Layers,
  LayoutGrid,
  Lightbulb,
  type LucideIcon,
  MousePointerClick,
  Palette,
  Rocket,
  Sparkles,
  Type,
  Zap,
} from "lucide-react";
import { type CollectionIconId, collectionIcon } from "@/lib/collectionIcons";

const GLYPHS: Record<CollectionIconId, LucideIcon> = {
  folder: Folder,
  bookmark: Bookmark,
  heart: Heart,
  sparkles: Sparkles,
  zap: Zap,
  flame: Flame,
  layers: Layers,
  box: Box,
  palette: Palette,
  brush: Brush,
  code: Code,
  layout: LayoutGrid,
  type: Type,
  image: Image,
  pointer: MousePointerClick,
  rocket: Rocket,
  lightbulb: Lightbulb,
  gem: Gem,
};

export function CollectionIcon({ icon, className = "size-3.5 shrink-0" }: { icon?: string; className?: string }) {
  const Glyph = GLYPHS[collectionIcon(icon)];
  return <Glyph className={className} strokeWidth={1.75} aria-hidden />;
}
