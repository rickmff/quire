import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { settle } from "@ui-sdk/core/testing";
import { createAgent } from "@ui-sdk/react/agent";
import { CollectionEditor } from "@/components/app/CollectionEditor";
import { COLLECTION_ICONS } from "@/lib/collectionIcons";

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

const show = (props: Partial<Parameters<typeof CollectionEditor>[0]> = {}) => {
  const onCommit = vi.fn();
  const onCancel = vi.fn();
  render(<CollectionEditor onCommit={onCommit} onCancel={onCancel} {...props} />);
  return { onCommit, onCancel, input: screen.getByRole("textbox", { name: "Collection name" }) };
};

const openPicker = async () => {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: /Collection icon/ }));
    await settle();
  });
  return screen.findByRole("radiogroup", { name: "Collection icon" });
};

describe("CollectionEditor", () => {
  it("starts on the plain folder and creates with it", () => {
    const { onCommit, input } = show();
    expect(screen.getByRole("button", { name: "Collection icon · Folder" })).toBeTruthy();
    fireEvent.change(input, { target: { value: "Heroes" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onCommit).toHaveBeenCalledWith("Heroes", "folder");
  });

  it("offers every icon once and creates with the one picked", async () => {
    const { onCommit, input } = show();
    await openPicker();
    const radios = screen.getAllByRole("radio");
    expect(radios.map((r) => r.getAttribute("aria-label"))).toEqual(COLLECTION_ICONS.map((i) => i.name));
    expect(screen.getByRole("radio", { name: "Folder" }).getAttribute("aria-checked")).toBe("true");
    await act(async () => {
      fireEvent.click(screen.getByRole("radio", { name: "Rocket" }));
      await settle();
    });
    expect(onCommit).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Collection icon · Rocket" })).toBeTruthy();
    fireEvent.change(input, { target: { value: "Launch" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onCommit).toHaveBeenCalledWith("Launch", "rocket");
  });

  it("keeps a collection's own icon when renaming and commits once", () => {
    const { onCommit, input } = show({ name: "Hearts", icon: "heart" });
    fireEvent.keyDown(input, { key: "Enter" });
    fireEvent.blur(input);
    expect(onCommit).toHaveBeenCalledTimes(1);
    expect(onCommit).toHaveBeenCalledWith("Hearts", "heart");
  });

  it("cancels on Escape without committing", () => {
    const { onCommit, onCancel, input } = show();
    fireEvent.keyDown(input, { key: "Escape" });
    fireEvent.blur(input);
    expect(onCancel).toHaveBeenCalled();
    expect(onCommit).not.toHaveBeenCalled();
  });

  it("names every control for an agent", () => {
    const agent = createAgent();
    show();
    const entries = agent.snapshot().filter((e) => !e.offPage && e.component !== "more");
    for (const e of entries) expect(e.label, `${e.component} ${e.ref} has no name`).toBeTruthy();
    expect(entries.map((e) => e.label)).toContain("Collection icon · Folder");
  });
});
