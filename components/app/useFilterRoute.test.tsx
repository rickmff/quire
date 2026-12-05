import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useFilterRoute } from "@/components/app/useFilterRoute";
import { useViewRoute } from "@/components/app/useViewRoute";
import { NO_FILTER } from "@/lib/filters";

vi.mock("next/navigation", () => ({ usePathname: () => window.location.pathname }));

beforeEach(() => window.history.replaceState(null, "", "/app/all-libraries"));
afterEach(cleanup);

const address = () => window.location.pathname + window.location.search;

describe("useFilterRoute", () => {
  it("reads the filter from the address", () => {
    window.history.replaceState(null, "", "/app/all-libraries?family=input&type=button&interaction=hover");
    const { result } = renderHook(() => useFilterRoute());
    expect(result.current[0]).toEqual({ family: "Input", type: "button", interaction: "hover" });
  });

  it("pushes a new filter and leaves the default family out", () => {
    const { result } = renderHook(() => useFilterRoute());
    act(() => result.current[1]({ ...NO_FILTER, family: "Input" }, "required"));
    expect(address()).toBe("/app/all-libraries?family=input");
    expect(result.current[0].family).toBe("Input");
    act(() => result.current[1]({ ...NO_FILTER, family: "Effect" }, "required"));
    expect(address()).toBe("/app/all-libraries");
    expect(result.current[0]).toEqual(NO_FILTER);
  });

  it("does not push the filter it already has", () => {
    const { result } = renderHook(() => useFilterRoute());
    const before = window.history.length;
    act(() => result.current[1](NO_FILTER, "optional"));
    expect(window.history.length).toBe(before);
  });

  it("follows Back", () => {
    const { result } = renderHook(() => useFilterRoute());
    act(() => result.current[1]({ ...NO_FILTER, family: "Input" }, "required"));
    act(() => {
      window.history.replaceState(null, "", "/app/all-libraries");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(result.current[0]).toEqual(NO_FILTER);
  });

  it("clears when the open view is picked again", () => {
    window.history.replaceState(null, "", "/app/all-libraries?family=input");
    const { result } = renderHook(() => ({ filter: useFilterRoute()[0], setView: useViewRoute()[1] }));
    expect(result.current.filter.family).toBe("Input");
    act(() => result.current.setView("libraries"));
    expect(address()).toBe("/app/all-libraries");
    expect(result.current.filter).toEqual(NO_FILTER);
  });
});
