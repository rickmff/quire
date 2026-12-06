import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { createAgent } from "@ui-sdk/react/agent";
import { Filters } from "@/components/gallery/Filters";
import { type Filter, type FilterMode, NO_FILTER, resolveFilter } from "@/lib/filters";

beforeAll(() => {
  HTMLElement.prototype.showPopover = function () {};
  HTMLElement.prototype.hidePopover = function () {};
  Element.prototype.getAnimations = () => [];
  Element.prototype.scrollIntoView = function () {};
  Element.prototype.checkVisibility = () => true;
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
afterEach(cleanup);

const item = (type: string, ...triggers: string[]) => ({ type, triggers });
const items = [
  item("button", "hover"),
  item("button", "click"),
  item("input"),
  item("background"),
  item("text-effect", "hover"),
  item("text-effect"),
  item("motion", "scroll"),
];

function Bar({
  mode,
  onChange,
  list = items,
}: {
  mode: FilterMode;
  onChange?: (f: Filter) => void;
  list?: typeof items;
}) {
  const [raw, setRaw] = useState(NO_FILTER);
  return (
    <Filters
      items={list}
      mode={mode}
      filter={resolveFilter(raw, list, mode)}
      onChange={(f) => {
        setRaw(f);
        onChange?.(f);
      }}
    />
  );
}

const checked = (group: string) =>
  screen.getByRole("radiogroup", { name: group }).querySelector("[data-checked]")?.textContent?.replace(/\s+/g, " ");

describe("Filters", () => {
  it("opens All libraries with Effects selected and shows its types", () => {
    render(<Bar mode="required" />);
    expect(checked("Family")).toBe("Effects 4");
    expect(screen.queryByRole("radio", { name: /^All/ })).not.toBeNull();
    expect(checked("Type")).toBe("All 4");
    expect(screen.getAllByRole("radio").map((r) => r.textContent?.replace(/\s+/g, " "))).toEqual([
      "Effects 4",
      "Inputs 3",
      "All 4",
      "Text effects 2",
      "Backgrounds 1",
      "Motion 1",
    ]);
  });

  it("starts a library's page on All and has no type row until a family is chosen", () => {
    render(<Bar mode="optional" />);
    expect(checked("Family")).toBe("All 7");
    expect(screen.queryByRole("radiogroup", { name: "Type" })).toBeNull();
  });

  it("clears the type and the interaction when the family changes", () => {
    const onChange = vi.fn();
    render(<Bar mode="required" onChange={onChange} />);
    fireEvent.click(screen.getByRole("radio", { name: /Text effects/ }));
    expect(onChange).toHaveBeenLastCalledWith({ family: "Effect", type: "text-effect", interaction: null });
    fireEvent.click(screen.getByRole("radio", { name: /Inputs/ }));
    expect(onChange).toHaveBeenLastCalledWith({ family: "Input", type: null, interaction: null });
    expect(checked("Type")).toBe("All 3");
  });

  it("moves the choice with the arrow keys", () => {
    const onChange = vi.fn();
    render(<Bar mode="required" onChange={onChange} />);
    const effects = screen.getByRole("radio", { name: /Effects/ });
    effects.focus();
    fireEvent.keyDown(effects, { key: "ArrowRight" });
    expect(onChange).toHaveBeenLastCalledWith({ family: "Input", type: null, interaction: null });
  });

  it("hides the family row where the view has one family, and keeps the types", () => {
    render(
      <Bar
        mode="required"
        list={items.filter((i) => i.type !== "background" && i.type !== "text-effect" && i.type !== "motion")}
      />,
    );
    expect(screen.queryByRole("radiogroup", { name: "Family" })).toBeNull();
    expect(checked("Type")).toBe("All 3");
  });

  it("shows only the interaction menu where the view has no family row", () => {
    render(<Bar mode="none" />);
    expect(screen.queryByRole("radiogroup")).toBeNull();
    expect(screen.getByRole("combobox", { name: "Interaction" })).toBeTruthy();
  });

  it("renders nothing with nothing to choose", () => {
    const { container } = render(<Bar mode="none" list={[item("input")]} />);
    expect(container.innerHTML).toBe("");
  });

  it("lets an agent find every control by name and choose a family", async () => {
    const agent = createAgent();
    const onChange = vi.fn();
    render(<Bar mode="required" onChange={onChange} />);
    const entries = agent.snapshot().filter((e) => !e.offPage && e.component !== "more");
    for (const e of entries) expect(e.label, `${e.component} ${e.ref} has no name`).toBeTruthy();
    expect(entries.map((e) => e.label)).toEqual(expect.arrayContaining(["Family", "Type", "Interaction"]));
    let result = await agent.act({ steps: [{ ref: "Family", action: "setValue", args: ["Input"] }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(onChange).toHaveBeenLastCalledWith({ family: "Input", type: null, interaction: null });
    result = await agent.act({ steps: [{ ref: "Interaction", action: "setValue", args: ["Hover"] }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(onChange).toHaveBeenLastCalledWith({ family: "Input", type: null, interaction: "hover" });
  });

  it("puts the libraries in the top row and keeps family and type chips for small screens", () => {
    const onLibrary = vi.fn();
    render(
      <Filters
        items={items}
        mode="required"
        filter={resolveFilter(NO_FILTER, items, "required")}
        onChange={() => {}}
        libraries={[
          { key: "magicui", name: "Magic UI", count: 5 },
          { key: "uibrik", name: "uibrik", count: 2 },
        ]}
        library="magicui"
        onLibrary={onLibrary}
      />,
    );
    expect(checked("Library")).toBe("Magic UI 5");
    expect(screen.getByRole("radiogroup", { name: "Family" }).className).toContain("md:hidden");
    fireEvent.click(screen.getByRole("radio", { name: /All libraries/ }));
    expect(onLibrary).toHaveBeenLastCalledWith(null);
  });
});
