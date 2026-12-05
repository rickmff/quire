import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { TypeTree } from "@/components/gallery/TypeTree";
import { type Filter, NO_FILTER, resolveFilter } from "@/lib/filters";

beforeAll(() => {
  Element.prototype.getAnimations = () => [];
  Element.prototype.scrollIntoView = function () {};
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
afterEach(cleanup);

const item = (type: string) => ({ type, triggers: [] });
const all = [item("button"), item("button"), item("input"), item("background"), item("text-effect"), item("motion")];

function Side({ list, onChange }: { list: typeof all; onChange?: (f: Filter) => void }) {
  const [raw, setRaw] = useState(NO_FILTER);
  return (
    <TypeTree
      items={list}
      filter={resolveFilter(raw, list, "required")}
      onChange={(f) => {
        setRaw(f);
        onChange?.(f);
      }}
    />
  );
}

const rows = () =>
  [...document.querySelectorAll('[data-slot="tree-label"]')].map((r) =>
    [...r.childNodes]
      .map((n) => n.textContent?.trim())
      .filter(Boolean)
      .join(" "),
  );

describe("TypeTree", () => {
  it("opens on Effects and lists its types with counts", () => {
    render(<Side list={all} />);
    expect(rows()).toEqual(["Effects 3", "Backgrounds 1", "Motion 1", "Text effects 1", "Inputs 3"]);
    expect(screen.getByRole("treeitem", { name: /^Effects/ }).getAttribute("aria-selected")).toBe("true");
  });

  it("leaves out families and types a library has none of", () => {
    render(<Side list={[item("button"), item("input")]} />);
    expect(rows()).toEqual(["Inputs 2", "Buttons 1", "Text input 1"]);
  });

  it("picks a type, then its family again", () => {
    const onChange = vi.fn();
    render(<Side list={all} onChange={onChange} />);
    fireEvent.click(screen.getByText("Motion"));
    expect(onChange).toHaveBeenLastCalledWith({ family: "Effect", type: "motion", interaction: null });
    fireEvent.click(screen.getByText("Inputs"));
    expect(onChange).toHaveBeenLastCalledWith({ family: "Input", type: null, interaction: null });
    expect(rows()).toEqual(["Effects 3", "Inputs 3", "Buttons 2", "Text input 1"]);
  });
});
