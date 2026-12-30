"use client";

import { FRAME_POOL } from "@/lib/features";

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

let ahead: string | undefined;
export function aheadMargin() {
  ahead ??= measureAhead();
  return ahead;
}
function measureAhead() {
  const net = (navigator as Navigator & { connection?: Connection }).connection;
  if (net?.saveData || /(^|-)2g$|^3g$/.test(net?.effectiveType ?? "")) return "200px 0px";
  if (matchMedia("(hover: none)").matches) return "200px 0px 25% 0px";
  return "200px 0px 50% 0px";
}

let parked: number | undefined;
const POOL_PARK = 8;
export function parkLimit() {
  parked ??= FRAME_POOL ? Math.min(measurePark(), POOL_PARK) : measurePark();
  return parked;
}
function measurePark() {
  const nav = navigator as Navigator & { connection?: Connection; deviceMemory?: number };
  if (nav.connection?.saveData || (nav.deviceMemory ?? 8) <= 2) return 0;
  if (matchMedia("(hover: none)").matches || (nav.deviceMemory ?? 8) <= 4) return 12;
  return 32;
}

export const KEEP_MARGIN = "50% 0px 75% 0px";

const SETTLE = 150;
const scrollWatchers = new Set<(scrolling: boolean) => void>();
let settle: ReturnType<typeof setTimeout> | undefined;
let scrolling = false;
function setScrolling(on: boolean) {
  if (scrolling === on) return;
  scrolling = on;
  scrollWatchers.forEach((cb) => cb(on));
}
function onScroll() {
  setScrolling(true);
  clearTimeout(settle);
  settle = setTimeout(() => setScrolling(false), SETTLE);
}

export const isScrolling = () => scrolling;

export function watchScrolling(cb: (scrolling: boolean) => void) {
  if (scrollWatchers.size === 0) addEventListener("scroll", onScroll, { passive: true, capture: true });
  scrollWatchers.add(cb);
  return () => {
    scrollWatchers.delete(cb);
    if (scrollWatchers.size > 0) return;
    removeEventListener("scroll", onScroll, { capture: true });
    clearTimeout(settle);
    scrolling = false;
  };
}
