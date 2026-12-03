import { useState } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { settle } from "@ui-sdk/core/testing";
import { createAgent } from "@ui-sdk/react/agent";
import { TYPE_GROUPS, TypePicker } from "@/components/app/TypePicker";
import { OTHER, TYPES } from "@/lib/types";
import { TooltipProvider } from "@/components/ui/tooltip";

beforeAll(() => {
  HTMLElement.prototype.showPopover = function () {};
  HTMLElement.prototype.hidePopover = function () {};
  Element.prototype.getAnimations = () => [];
  Element.prototype.scrollIntoView = function () {};
  Element.prototype.checkVisibility = () => true;
  Element.prototype.getClientRects = () => [] as unknown as DOMRectList;
  document.elementFromPoint = () => null;
  document.elementsFromPoint = () => [];
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  document.head.append(
    Object.assign(document.createElement("style"), { textContent: "[popover] { display: block !important }" }),
  );
});
afterEach(cleanup);

function Picker({ onChange }: { onChange: (type: string) => void }) {
  const [type, setType] = useState("input");
  return (
    <TooltipProvider>
      <TypePicker
        value={type}
        onChange={(t) => {
          setType(t);
          onChange(t);
        }}
      />
    </TooltipProvider>
  );
}
const show = (onChange: (type: string) => void) => render(<Picker onChange={onChange} />);

const open = async () => {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: /Change type/ }));
    await settle();
  });
  return screen.findByRole("combobox", { name: "Component type" });
};

describe("TypePicker", () => {
  it("groups every type once, by family", () => {
    const ids = TYPE_GROUPS.flatMap((g) => g.types.map((t) => t.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.sort()).toEqual([...TYPES, OTHER].map((t) => t.id).sort());
    expect(TYPE_GROUPS.at(-1)?.family).toBe(OTHER.family);
  });

  it("names the trigger", () => {
    show(() => {});
    expect(screen.getByRole("button", { name: "Change type" })).toBeTruthy();
  });

  it("filters by name and chooses with the keyboard", async () => {
    const onChange = vi.fn();
    show(onChange);
    const input = await open();
    await act(async () => {
      fireEvent.change(input, { target: { value: "popov" } });
      await settle();
    });
    const options = screen.getAllByRole("option").filter((o) => !o.hidden && o.closest("[hidden]") === null);
    expect(options.map((o) => o.textContent)).toEqual(["Popover"]);
    await act(async () => {
      fireEvent.keyDown(input, { key: "Enter" });
    });
    expect(onChange).toHaveBeenCalledWith("popover");
  });

  it("does not report the type it already has", async () => {
    const onChange = vi.fn();
    show(onChange);
    await open();
    await act(async () => {
      fireEvent.click(screen.getByRole("option", { name: "Text input" }));
    });
    expect(onChange).not.toHaveBeenCalled();
  });

  it("lets an agent find the picker and change the type", async () => {
    const agent = createAgent();
    const onChange = vi.fn();
    show(onChange);
    const entries = agent.snapshot().filter((e) => !e.offPage && e.component !== "more");
    for (const e of entries) expect(e.label, `${e.component} ${e.ref} has no name`).toBeTruthy();
    expect(entries.map((e) => e.label)).toContain("Change type");
    const result = await agent.act({ steps: [{ ref: "Change type", action: "setValue", args: ["Popover"] }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(onChange).toHaveBeenCalledWith("popover");
  });
});
