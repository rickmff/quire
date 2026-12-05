"use client";

import { useMemo } from "react";
import {
  Tree,
  TreeItem,
  TreeItemIndicator,
  TreeItemLabel,
  type TreeItemData,
  visibleTreeRows,
} from "@ui-sdk/react/tree";
import { ChevronRightIcon } from "lucide-react";
import { type Filter, familyFacets, typeFacets } from "@/lib/filters";

const ROW =
  "group flex h-7 w-full cursor-pointer items-center gap-2 pr-1 text-left whitespace-nowrap outline-none transition-colors focus-visible:text-fg";
const COUNT = "ml-auto text-[11px] text-faint tabular-nums";

export const typeNodeValue = (family: string, type?: string | null) => (type ? `${family}/${type}` : family);

export function TypeTree<T extends { type: string; triggers: string[] }>({
  items,
  filter,
  onChange,
}: {
  items: T[];
  filter: Filter;
  onChange: (filter: Filter) => void;
}) {
  const { nodes, counts } = useMemo(() => {
    const counts = new Map<string, number>();
    const nodes: TreeItemData[] = familyFacets(items).map((f) => {
      counts.set(f.id, f.count);
      return {
        value: f.id,
        label: f.name,
        children: typeFacets(items, f.id).map((t) => {
          const value = typeNodeValue(f.id, t.id);
          counts.set(value, t.count);
          return { value, label: t.name };
        }),
      };
    });
    return { nodes, counts };
  }, [items]);
  const expanded = useMemo(() => (filter.family ? [filter.family] : []), [filter.family]);
  const rows = useMemo(() => visibleTreeRows(nodes, expanded), [nodes, expanded]);
  if (!nodes.length) return null;

  const pick = (value: string | null) => {
    if (!value) return;
    const [family, type = null] = value.split("/");
    if (family === filter.family && type === filter.type) return;
    onChange({ family, type, interaction: null });
  };

  return (
    <Tree
      aria-label="Component types"
      items={nodes}
      value={filter.family ? typeNodeValue(filter.family, filter.type) : null}
      onValueChange={(v) => pick(typeof v === "string" ? v : null)}
      expanded={expanded}
      onExpandedChange={(open) => pick(open.find((f) => f !== filter.family) ?? null)}
      className="flex flex-col"
    >
      {rows.map(({ item, level }) => (
        <TreeItem key={item.value} value={item.value}>
          {level === 1 ? (
            <TreeItemLabel
              data-row
              className={`${ROW} text-muted hover:text-fg data-expanded:text-fg data-selected:text-fg`}
            >
              <span className="hidden w-[26px] shrink-0 items-center justify-end pr-1.5 md:flex">
                <TreeItemIndicator className="flex text-faint transition-transform duration-200 data-expanded:rotate-90 motion-reduce:transition-none">
                  <ChevronRightIcon aria-hidden="true" className="size-3" />
                </TreeItemIndicator>
              </span>
              {item.label}
              <span className={COUNT}>{counts.get(item.value)}</span>
            </TreeItemLabel>
          ) : (
            <TreeItemLabel
              data-row
              className={`${ROW} h-6 pl-[34px] text-[12px] text-muted hover:text-fg data-selected:text-accent`}
            >
              {item.label}
              <span className={COUNT}>{counts.get(item.value)}</span>
            </TreeItemLabel>
          )}
        </TreeItem>
      ))}
    </Tree>
  );
}
