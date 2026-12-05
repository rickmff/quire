"use client";

import { useMemo } from "react";
import { SegmentedControl, SegmentedControlItem } from "@ui-sdk/react/segmented-control";
import { Select, SelectContent, SelectItem, SelectLabel, SelectTrigger } from "@ui-sdk/react/select";
import { ChevronDownIcon } from "lucide-react";
import {
  type Facet,
  type Filter,
  type FilterMode,
  applyFilter,
  familyFacets,
  interactionFacets,
  typeFacets,
} from "@/lib/filters";

const ALL = "all";
const ANY = "any";

const ROW = "-mx-1 flex min-w-0 gap-0.5 overflow-x-auto px-1 py-0.5";
const CHIP =
  "group h-7 shrink-0 cursor-pointer rounded-md px-2 whitespace-nowrap outline-none transition-colors focus-visible:ring-1 focus-visible:ring-muted data-checked:bg-hover data-checked:text-fg data-unchecked:text-faint data-unchecked:hover:text-muted";

function Chips({
  label,
  value,
  all,
  facets,
  onChange,
  className,
}: {
  label: string;
  value: string | null;
  all?: number;
  facets: Facet[];
  onChange: (id: string | null) => void;
  className: string;
}) {
  return (
    <SegmentedControl
      aria-label={label}
      value={value ?? ALL}
      onValueChange={(v) => typeof v === "string" && onChange(v === ALL ? null : v)}
      className={`${ROW} ${className}`}
    >
      {all !== undefined && (
        <SegmentedControlItem value={ALL} className={CHIP}>
          All <span className="tabular-nums group-data-checked:opacity-60">{all}</span>
        </SegmentedControlItem>
      )}
      {facets.map((f) => (
        <SegmentedControlItem key={f.id} value={f.id} className={CHIP}>
          {f.name} <span className="tabular-nums group-data-checked:opacity-60">{f.count}</span>
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
}

const LIBRARY =
  "group h-7 shrink-0 cursor-pointer px-1 whitespace-nowrap outline-none transition-colors select-text focus-visible:text-fg data-checked:text-fg data-unchecked:text-faint data-unchecked:hover:text-muted";

export type LibraryOption = { key: string; name: string; count: number };

function Libraries({
  options,
  value,
  onChange,
}: {
  options: LibraryOption[];
  value: string | null;
  onChange: (key: string | null) => void;
}) {
  const total = options.reduce((n, o) => n + o.count, 0);
  return (
    <SegmentedControl
      aria-label="Library"
      value={value ?? ALL}
      onValueChange={(v) => typeof v === "string" && onChange(v === ALL ? null : v)}
      className="-mx-1 flex min-w-0 flex-1 gap-3 overflow-x-auto px-1 py-0.5 text-[13px]"
    >
      {[{ key: ALL, name: "All libraries", count: total }, ...options].map((o) => (
        <SegmentedControlItem key={o.key} value={o.key} className={LIBRARY}>
          {o.name} <span className="text-faint tabular-nums">{o.count}</span>
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
}

export function Filters<T extends { type: string; triggers: string[] }>({
  items,
  filter,
  mode,
  onChange,
  libraries,
  library = null,
  onLibrary,
}: {
  items: T[];
  filter: Filter;
  mode: FilterMode;
  onChange: (filter: Filter) => void;
  libraries?: LibraryOption[];
  library?: string | null;
  onLibrary?: (key: string | null) => void;
}) {
  const families = useMemo(() => (mode === "none" ? [] : familyFacets(items)), [items, mode]);
  const types = useMemo(() => (filter.family ? typeFacets(items, filter.family) : []), [items, filter.family]);
  const interactions = useMemo(
    () => interactionFacets(applyFilter(items, { ...filter, interaction: null })),
    [items, filter],
  );

  const showLibraries = Boolean(libraries?.length && onLibrary);
  const showFamilies = families.length > 1;
  const showTypes = types.length > 1;
  const showInteractions = interactions.length > 1 || Boolean(filter.interaction);
  if (!showLibraries && !showFamilies && !showTypes && !showInteractions) return null;
  const chipsAt = showLibraries ? "md:hidden" : "";

  const familyChips = (className: string) => (
    <Chips
      label="Family"
      value={filter.family}
      all={mode === "optional" ? items.length : undefined}
      facets={families}
      onChange={(family) => onChange({ family, type: null, interaction: null })}
      className={className}
    />
  );
  const inFamily = types.reduce((n, t) => n + t.count, 0);
  const current = interactions.find((x) => x.id === filter.interaction);

  return (
    <div className="flex flex-col gap-0.5 pb-2">
      <div className="flex items-center gap-3">
        {showLibraries && libraries && onLibrary ? (
          <Libraries options={libraries} value={library} onChange={onLibrary} />
        ) : showFamilies ? (
          familyChips("flex-1 text-[13px]")
        ) : (
          <span className="flex-1" />
        )}
        {showInteractions && (
          <Select
            value={filter.interaction ?? ANY}
            onValueChange={(v) => typeof v === "string" && onChange({ ...filter, interaction: v === ANY ? null : v })}
          >
            <SelectLabel className="sr-only">Interaction</SelectLabel>
            <SelectTrigger className="flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-md px-2 text-[12px] whitespace-nowrap text-faint transition-colors outline-none hover:text-muted focus-visible:ring-1 focus-visible:ring-muted data-open:bg-hover data-open:text-fg">
              <span className={current ? "text-fg" : undefined}>{current ? current.name : "Interaction"}</span>
              <ChevronDownIcon aria-hidden="true" className="size-3" />
            </SelectTrigger>
            <SelectContent
              align="end"
              sideOffset={6}
              collisionPadding={8}
              className="z-50 min-w-40 rounded-lg bg-panel p-1 text-[13px] shadow-[0_12px_32px_-8px_rgb(0_0_0/0.6)] ring-1 ring-line transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0"
            >
              {[{ id: ANY, name: "Any interaction", count: undefined }, ...interactions].map((x) => (
                <SelectItem
                  key={x.id}
                  value={x.id}
                  label={x.name}
                  className="flex cursor-pointer items-center justify-between gap-4 rounded-md px-2 py-1.5 text-muted transition-colors duration-75 data-highlighted:bg-hover data-highlighted:text-fg data-selected:text-fg"
                >
                  {x.name}
                  {x.count !== undefined && (
                    <span aria-hidden="true" className="text-faint tabular-nums">
                      {x.count}
                    </span>
                  )}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>
      {showLibraries && showFamilies && familyChips(`text-[13px] ${chipsAt}`)}
      {showTypes && (
        <Chips
          label="Type"
          value={filter.type}
          all={inFamily}
          facets={types}
          onChange={(type) => onChange({ ...filter, type, interaction: null })}
          className={`text-[12px] ${chipsAt}`}
        />
      )}
    </div>
  );
}
