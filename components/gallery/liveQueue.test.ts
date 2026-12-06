import { describe, expect, it, vi } from "vitest";
import { liveCache, liveQueue } from "@/components/gallery/liveQueue";

describe("liveQueue", () => {
  it("starts at most the limit at once and starts the next one when a slot frees", () => {
    const q = liveQueue(2);
    const starts = [vi.fn(), vi.fn(), vi.fn()];
    const tickets = starts.map((s) => q.request(s));
    expect(starts.map((s) => s.mock.calls.length)).toEqual([1, 1, 0]);
    tickets[0].free();
    expect(starts[2]).toHaveBeenCalledOnce();
    expect(q.busy).toBe(2);
  });

  it("drops a waiting request that is freed before it starts", () => {
    const q = liveQueue(1);
    const first = q.request(() => {});
    const late = vi.fn();
    q.request(late).free();
    expect(q.waiting).toBe(0);
    first.free();
    expect(late).not.toHaveBeenCalled();
    expect(q.busy).toBe(0);
  });

  it("ignores a second free of the same slot", () => {
    const q = liveQueue(1);
    const { free } = q.request(() => {});
    const next = vi.fn();
    q.request(next);
    free();
    free();
    expect(q.busy).toBe(1);
    expect(next).toHaveBeenCalledOnce();
  });

  it("starts a card ahead of the screen only once every card on screen has loaded", () => {
    const q = liveQueue(3);
    const screen = q.request(() => {});
    const ahead = vi.fn();
    q.request(ahead, false);
    expect(ahead).not.toHaveBeenCalled();
    screen.free();
    expect(ahead).toHaveBeenCalledOnce();
  });

  it("serves a card on screen before cards that wait ahead of it", () => {
    const q = liveQueue(1);
    const first = q.request(() => {});
    const ahead = vi.fn();
    const screen = vi.fn();
    q.request(ahead, false);
    q.request(screen);
    first.free();
    expect(screen).toHaveBeenCalledOnce();
    expect(ahead).not.toHaveBeenCalled();
  });

  it("keeps one slot free for the screen while cards ahead load", () => {
    const q = liveQueue(3);
    const ahead = [vi.fn(), vi.fn(), vi.fn()];
    ahead.forEach((s) => q.request(s, false));
    expect(ahead.map((s) => s.mock.calls.length)).toEqual([1, 1, 0]);
    const screen = vi.fn();
    q.request(screen);
    expect(screen).toHaveBeenCalledOnce();
  });

  it("moves a waiting card to the front when it reaches the screen", () => {
    const q = liveQueue(2);
    const busy = q.request(() => {});
    const ahead = vi.fn();
    const later = q.request(ahead, false);
    expect(ahead).not.toHaveBeenCalled();
    later.hurry();
    expect(ahead).toHaveBeenCalledOnce();
    busy.free();
  });

  it("starts nothing while held and resumes when released", () => {
    const q = liveQueue(2);
    q.hold(true);
    const start = vi.fn();
    q.request(start);
    expect(start).not.toHaveBeenCalled();
    q.hold(false);
    expect(start).toHaveBeenCalledOnce();
  });

  it("starts one card per deferred turn", () => {
    const turns: (() => void)[] = [];
    const q = liveQueue(3, (run) => turns.push(run));
    const starts = [vi.fn(), vi.fn()];
    starts.forEach((s) => q.request(s));
    expect(turns).toHaveLength(1);
    turns.shift()!();
    expect(starts.map((s) => s.mock.calls.length)).toEqual([1, 0]);
    turns.shift()!();
    expect(starts.map((s) => s.mock.calls.length)).toEqual([1, 1]);
  });
});

describe("liveCache", () => {
  it("evicts the frame parked longest ago once the limit is passed", () => {
    const cache = liveCache(() => 2);
    const evicts = [vi.fn(), vi.fn(), vi.fn()];
    evicts.forEach((e) => cache.park(e));
    expect(evicts.map((e) => e.mock.calls.length)).toEqual([1, 0, 0]);
    expect(cache.size).toBe(2);
  });

  it("keeps a frame that comes back on screen out of the count", () => {
    const cache = liveCache(() => 1);
    const back = vi.fn();
    const unpark = cache.park(back);
    unpark();
    const other = vi.fn();
    cache.park(other);
    expect(back).not.toHaveBeenCalled();
    expect(other).not.toHaveBeenCalled();
  });

  it("evicts at once when nothing may stay parked", () => {
    const cache = liveCache(() => 0);
    const evict = vi.fn();
    cache.park(evict);
    expect(evict).toHaveBeenCalledOnce();
    expect(cache.size).toBe(0);
  });

  it("lets twice the limit park while busy and trims back once it settles", () => {
    let busy = true;
    const cache = liveCache(
      () => 2,
      () => busy,
    );
    const evicts = [vi.fn(), vi.fn(), vi.fn(), vi.fn(), vi.fn()];
    evicts.forEach((e) => cache.park(e));
    expect(evicts.map((e) => e.mock.calls.length)).toEqual([1, 0, 0, 0, 0]);
    busy = false;
    cache.trim();
    expect(evicts.map((e) => e.mock.calls.length)).toEqual([1, 1, 1, 0, 0]);
    expect(cache.size).toBe(2);
  });
});
