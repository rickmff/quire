import { describe, expect, it, vi } from "vitest";
import { liveQueue } from "@/components/gallery/liveQueue";

describe("liveQueue", () => {
  it("starts at most the limit at once and starts the next one when a slot frees", () => {
    const q = liveQueue(2);
    const starts = [vi.fn(), vi.fn(), vi.fn()];
    const frees = starts.map((s) => q.request(s));
    expect(starts.map((s) => s.mock.calls.length)).toEqual([1, 1, 0]);
    frees[0]();
    expect(starts[2]).toHaveBeenCalledOnce();
    expect(q.busy).toBe(2);
  });

  it("drops a waiting request that is freed before it starts", () => {
    const q = liveQueue(1);
    const first = q.request(() => {});
    const late = vi.fn();
    q.request(late)();
    expect(q.waiting).toBe(0);
    first();
    expect(late).not.toHaveBeenCalled();
    expect(q.busy).toBe(0);
  });

  it("ignores a second free of the same slot", () => {
    const q = liveQueue(1);
    const free = q.request(() => {});
    const next = vi.fn();
    q.request(next);
    free();
    free();
    expect(q.busy).toBe(1);
    expect(next).toHaveBeenCalledOnce();
  });
});
