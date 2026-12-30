import { describe, expect, it } from "vitest";
import { framePool, poolKey, swapMessage } from "@/components/gallery/framePool";

type Movable = HTMLElement & { moveBefore?: (node: Node, child: Node | null) => void };

function movable<T extends HTMLElement>(el: T) {
  (el as Movable).moveBefore = (node, child) => el.insertBefore(node, child);
  return el;
}
function setup(limit = 2) {
  movable(document.body);
  const origCreate = document.createElement.bind(document);
  document.createElement = ((tag: string) => movable(origCreate(tag))) as typeof document.createElement;
  const pool = framePool(limit);
  const card = () => movable(document.body.appendChild(origCreate("div")));
  const frame = (host: HTMLElement) => host.appendChild(origCreate("iframe"));
  return { pool, card, frame, restore: () => (document.createElement = origCreate) };
}

describe("poolKey and swapMessage", () => {
  it("keys a frame by library, theme, card mode and stage run", () => {
    expect(poolKey("/stage/magicui/index.html?c=a&theme=dark&live=1&card=1", 2)).toBe("magicui|dark|1|2");
    expect(poolKey("/stage/magicui/index.html?c=b&theme=dark&live=1&card=1&v=x", 2)).toBe("magicui|dark|1|2");
    expect(poolKey("/stage/uibrik/index.html?c=a&theme=dark&live=1", 0)).toBe("uibrik|dark|0|0");
  });

  it("asks the stage for the demo, its variant and its props", () => {
    expect(swapMessage('/stage/magicui/index.html?c=a&theme=dark&v=b&p={"x":1}')).toEqual({
      source: "quire-pool",
      c: "a",
      v: "b",
      p: '{"x":1}',
    });
  });
});

describe("framePool", () => {
  it("keeps a ready frame that speaks the pool and hands it to the next card of its library", () => {
    const { pool, card, frame, restore } = setup();
    const a = card();
    const f = frame(a);
    pool.able(f);
    expect(pool.give("magicui|dark|1|0", f, true, "*")).toBe(true);
    expect(f.parentElement?.hidden).toBe(true);
    const b = card();
    expect(pool.take("uibrik|dark|1|0", b)).toBeUndefined();
    expect(pool.take("magicui|dark|1|0", b)).toBe(f);
    expect(f.parentElement).toBe(b);
    restore();
  });

  it("drops frames that never got ready or never said they can swap", () => {
    const { pool, card, frame, restore } = setup();
    const f = frame(card());
    expect(pool.give("magicui|dark|1|0", f, true, "*")).toBe(false);
    pool.able(f);
    expect(pool.give("magicui|dark|1|0", f, false, "*")).toBe(false);
    expect(pool.size).toBe(0);
    restore();
  });

  it("removes the oldest frame past the limit and every frame of an older stage run", () => {
    const { pool, card, frame, restore } = setup(2);
    const frames = [0, 1, 2].map(() => frame(card()));
    for (const f of frames) {
      pool.able(f);
      pool.give("magicui|dark|1|0", f, true, "*");
    }
    expect(pool.size).toBe(2);
    expect(frames[0].isConnected).toBe(false);
    expect(pool.take("magicui|dark|1|1", card())).toBeUndefined();
    expect(pool.size).toBe(0);
    expect(frames[2].isConnected).toBe(false);
    restore();
  });
});
