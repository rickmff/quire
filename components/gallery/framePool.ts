type Movable = HTMLElement & { moveBefore?: (node: Node, child: Node | null) => void };
type Free = { key: string; frame: HTMLIFrameElement };

export const POOL_LIMIT = 12;

export function poolKey(src: string, run: number) {
  const url = new URL(src, "http://stage.invalid");
  const lib = url.pathname.split("/")[2] ?? "";
  return `${lib}|${url.searchParams.get("theme") ?? ""}|${url.searchParams.has("card") ? 1 : 0}|${run}`;
}

export function swapMessage(src: string) {
  const q = new URL(src, "http://stage.invalid").searchParams;
  return { source: "quire-pool", c: q.get("c") ?? "", v: q.get("v") ?? undefined, p: q.get("p") ?? undefined };
}

export function framePool(limit = POOL_LIMIT, doc: Document = document) {
  const free: Free[] = [];
  const able = new WeakSet<HTMLIFrameElement>();
  let holder: Movable | undefined;
  const hold = () => {
    if (!holder?.isConnected) {
      holder = doc.createElement("div");
      holder.hidden = true;
      holder.setAttribute("aria-hidden", "true");
      doc.body.appendChild(holder);
    }
    return holder;
  };
  const drop = (i: number) => free.splice(i, 1)[0]?.frame.remove();
  return {
    supported: () => typeof (doc.body as Movable).moveBefore === "function",
    able: (frame: HTMLIFrameElement) => able.add(frame),
    take(key: string, into: Movable) {
      const run = key.slice(key.lastIndexOf("|"));
      for (let i = free.length - 1; i >= 0; i--) if (!free[i].key.endsWith(run)) drop(i);
      const i = free.findLastIndex((f) => f.key === key);
      if (i < 0 || !into.moveBefore) return undefined;
      const { frame } = free.splice(i, 1)[0];
      into.moveBefore(frame, null);
      return frame;
    },
    give(key: string, frame: HTMLIFrameElement, ready: boolean, target: string) {
      const box = hold();
      if (!ready || !able.has(frame) || !frame.isConnected || !box.moveBefore) return false;
      box.moveBefore(frame, null);
      frame.contentWindow?.postMessage({ source: "quire-pool", c: "" }, target);
      free.push({ key, frame });
      while (free.length > limit) drop(0);
      return true;
    },
    get size() {
      return free.length;
    },
  };
}
