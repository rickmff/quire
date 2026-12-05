"use client";

import { useRef, useState } from "react";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@ui-sdk/react/popover";
import { Radio, RadioGroup } from "@ui-sdk/react/radio";
import { CollectionIcon } from "@/components/app/CollectionIcon";
import {
  COLLECTION_ICONS,
  type CollectionIconId,
  DEFAULT_COLLECTION_ICON,
  collectionIcon,
  iconName,
} from "@/lib/collectionIcons";

export function CollectionIconPicker({
  value,
  onChange,
  returnTo,
}: {
  value: CollectionIconId;
  onChange: (icon: CollectionIconId) => void;
  returnTo: HTMLElement | null;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        aria-label={`Collection icon · ${iconName(value)}`}
        onMouseDown={(e) => e.preventDefault()}
        className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-md text-muted transition hover:bg-hover hover:text-fg data-open:bg-hover data-open:text-fg"
      >
        <CollectionIcon icon={value} />
      </PopoverTrigger>
      <PopoverContent
        side="bottom"
        align="start"
        sideOffset={6}
        collisionPadding={8}
        data-collection-icons=""
        initialFocus="[data-checked]"
        finalFocus={returnTo ?? undefined}
        className="z-50 rounded-lg bg-panel p-1.5 shadow-[0_12px_32px_-8px_rgb(0_0_0/0.6)] ring-1 ring-line transition-opacity duration-150 data-starting-style:opacity-0 data-ending-style:opacity-0"
      >
        <PopoverTitle className="px-1 pt-0.5 pb-1.5 text-[11px] text-faint">Icon</PopoverTitle>
        <RadioGroup
          aria-label="Collection icon"
          value={value}
          onValueChange={(v, details) => {
            if (typeof v !== "string") return;
            onChange(collectionIcon(v));
            if (details.reason === "item-press") setOpen(false);
          }}
          className="grid grid-cols-6 gap-0.5"
        >
          {COLLECTION_ICONS.map((i) => (
            <Radio
              key={i.id}
              value={i.id}
              aria-label={i.name}
              className="grid size-7 cursor-pointer place-items-center rounded-md text-muted outline-none transition-colors hover:bg-hover hover:text-fg focus-visible:ring-1 focus-visible:ring-muted data-checked:bg-hover data-checked:text-fg"
            >
              <CollectionIcon icon={i.id} />
            </Radio>
          ))}
        </RadioGroup>
      </PopoverContent>
    </Popover>
  );
}

export function CollectionEditor({
  name,
  icon = DEFAULT_COLLECTION_ICON,
  placeholder,
  onName,
  onCommit,
  onCancel,
}: {
  name?: string;
  icon?: CollectionIconId;
  placeholder?: string;
  onName?: (name: string) => void;
  onCommit: (name: string, icon: CollectionIconId) => void;
  onCancel: () => void;
}) {
  const [text, setText] = useState(name ?? "");
  const [look, setLook] = useState<CollectionIconId>(icon);
  const [input, setInput] = useState<HTMLInputElement | null>(null);
  const done = useRef(false);
  const commit = () => {
    if (done.current) return;
    done.current = true;
    onCommit(text, look);
  };
  const cancel = () => {
    done.current = true;
    onCancel();
  };

  return (
    <div
      onBlur={(e) => {
        const to = e.relatedTarget as Node | null;
        if (to && (e.currentTarget.contains(to) || (to instanceof Element && to.closest("[data-collection-icons]"))))
          return;
        commit();
      }}
      className="flex h-7 shrink-0 items-center gap-1 md:ml-[27px]"
    >
      <CollectionIconPicker value={look} onChange={setLook} returnTo={input} />
      <input
        ref={setInput}
        autoFocus
        aria-label="Collection name"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          onName?.(e.target.value);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") commit();
          if (e.key === "Escape") cancel();
        }}
        placeholder={placeholder}
        className="h-7 min-w-0 flex-1 rounded-md bg-field px-2 outline-none transition-colors placeholder:text-faint focus:bg-field-focus"
      />
    </div>
  );
}
