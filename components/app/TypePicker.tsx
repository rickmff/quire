"use client";

import { useState } from "react";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIndicator,
  ComboboxItemText,
  ComboboxList,
  ComboboxTrigger,
} from "@ui-sdk/react/combobox";
import { CheckIcon, SearchIcon } from "lucide-react";
import { Tip } from "@/components/ui/tooltip";
import { TagIcon } from "@/components/app/icons";
import { groupLabel } from "@/lib/groups";
import { OTHER, TYPES, typeById } from "@/lib/types";

export const TYPE_GROUPS = (() => {
  const byFamily = new Map<string, typeof TYPES>();
  for (const t of [...TYPES, OTHER]) byFamily.set(t.family, [...(byFamily.get(t.family) ?? []), t]);
  return [...byFamily].map(([family, types]) => ({
    family,
    label: groupLabel(family),
    types: [...types].sort((a, b) => a.name.localeCompare(b.name)),
  }));
})();

export function TypePicker({ value, onChange }: { value: string; onChange: (type: string) => void }) {
  const [button, setButton] = useState<HTMLButtonElement | null>(null);
  const [query, setQuery] = useState("");
  const current = typeById(value);

  return (
    <Combobox
      value={current.id}
      onValueChange={(v) => {
        if (typeof v === "string" && v !== current.id) onChange(v);
      }}
      itemToLabel={(id) => typeById(String(id)).name}
      query={query}
      onQueryChange={setQuery}
      onOpenChange={(open) => open && setQuery("")}
      onOpenChangeComplete={(open) => !open && button?.focus()}
      autoHighlight="always"
    >
      <Tip label={`Change type · ${current.name}`}>
        <ComboboxTrigger
          ref={setButton}
          aria-label="Change type"
          className="grid size-6 cursor-pointer place-items-center rounded text-muted transition hover:bg-hover hover:text-fg data-open:bg-hover data-open:text-fg"
        >
          <TagIcon />
        </ComboboxTrigger>
      </Tip>
      <ComboboxContent
        anchor={button}
        side="bottom"
        align="end"
        sideOffset={6}
        collisionPadding={8}
        className="z-50 flex w-64 flex-col overflow-hidden rounded-lg bg-panel text-[13px] shadow-[0_12px_32px_-8px_rgb(0_0_0/0.6)] ring-1 ring-line [--list-height:var(--available-height)] data-starting-style:opacity-0 data-ending-style:opacity-0 transition-opacity duration-150"
      >
        <div className="flex items-center gap-2 border-b border-line px-2.5">
          <SearchIcon aria-hidden="true" className="size-3.5 shrink-0 text-faint" />
          <ComboboxInput
            autoFocus
            aria-label="Component type"
            placeholder="Search types…"
            className="h-9 w-full bg-transparent text-fg outline-none placeholder:text-faint"
          />
        </div>
        <ComboboxEmpty className="not-data-empty:hidden px-3 py-6 text-center text-[12px] text-faint">
          No type matches.
        </ComboboxEmpty>
        <ComboboxList className="max-h-[min(calc(var(--list-height,460px)-48px),420px)] overflow-y-auto overscroll-contain p-1">
          {TYPE_GROUPS.map((g) => (
            <ComboboxGroup key={g.family} className="not-first:mt-1">
              <ComboboxGroupLabel className="sticky -top-1 z-10 bg-panel px-2 pt-2 pb-1 text-[11px] text-faint">
                {g.label}
              </ComboboxGroupLabel>
              {g.types.map((t) => (
                <ComboboxItem
                  key={t.id}
                  value={t.id}
                  label={t.name}
                  keywords={[g.family, g.label]}
                  className="flex cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-1.5 text-muted transition-colors duration-75 data-highlighted:bg-hover data-highlighted:text-fg data-selected:text-fg"
                >
                  <ComboboxItemText className="truncate">
                    {(state) =>
                      state.segments.map((s, i) =>
                        s.match ? (
                          <mark key={i} className="bg-transparent text-fg underline underline-offset-2">
                            {s.text}
                          </mark>
                        ) : (
                          s.text
                        ),
                      )
                    }
                  </ComboboxItemText>
                  <ComboboxItemIndicator>
                    <CheckIcon aria-hidden="true" className="size-3.5" />
                  </ComboboxItemIndicator>
                </ComboboxItem>
              ))}
            </ComboboxGroup>
          ))}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
