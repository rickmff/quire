"use client";

type Zone = { io: IntersectionObserver; watchers: Map<Element, (inside: boolean) => void> };
const zones = new Map<string, Zone>();

export function watchZone(el: Element, margin: string, cb: (inside: boolean) => void) {
  let zone = zones.get(margin);
  if (!zone) {
    const watchers = new Map<Element, (inside: boolean) => void>();
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => watchers.get(e.target)?.(e.isIntersecting)),
      { rootMargin: margin },
    );
    zone = { io, watchers };
    zones.set(margin, zone);
  }
  const { io, watchers } = zone;
  watchers.set(el, cb);
  io.observe(el);
  return () => {
    watchers.delete(el);
    io.unobserve(el);
  };
}

type Connection = { saveData?: boolean; effectiveType?: string };

export function aheadMargin() {
  const net = (navigator as Navigator & { connection?: Connection }).connection;
  if (net?.saveData || /(^|-)2g$|^3g$/.test(net?.effectiveType ?? "")) return "200px 0px";
  if (matchMedia("(hover: none)").matches) return "200px 0px 50% 0px";
  return "200px 0px 100% 0px";
}
