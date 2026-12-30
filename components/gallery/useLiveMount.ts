"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
  KEEP_MARGIN,
  aheadMargin,
  isScrolling,
  parkLimit,
  watchScrolling,
  watchZone,
} from "@/components/gallery/hooks";
import { liveCache, liveQueue, type LiveTicket } from "@/components/gallery/liveQueue";
import { useStageRun } from "@/components/gallery/stagePulse";

const LOADING = 3;
const GIVE_UP = 6000;
const WANTED_ALONE = 1000;
const nextFrame = (run: () => void) => requestAnimationFrame(() => setTimeout(run, 0));
const queue = liveQueue(LOADING, (run) => (typeof requestAnimationFrame === "function" ? nextFrame(run) : run()));
const parked = liveCache(parkLimit, isScrolling);
let holding = false;
function holdWhileScrolling() {
  if (holding) return;
  holding = true;
  watchScrolling((on) => {
    queue.hold(on);
    if (!on) parked.trim();
  });
}

export function useLiveMount(enabled: boolean) {
  const [el, setEl] = useState<HTMLElement | null>(null);
  const [ahead, setAhead] = useState(false);
  const [kept, setKept] = useState(false);
  const [seen, setSeen] = useState(false);
  const [granted, setGranted] = useState(false);
  const [near, setNear] = useState(false);
  const [evicted, setEvicted] = useState(false);
  const run = useStageRun();
  if (!enabled && near) setNear(false);
  else if (enabled && ahead && !near) setNear(true);
  else if (enabled && !kept && !ahead && near && (evicted || !granted)) setNear(false);
  if (evicted && (!near || kept || ahead)) setEvicted(false);
  const out = near && granted && !kept && !ahead;
  const ticket = useRef<LiveTicket>(undefined);
  const urgent = useEffectEvent(() => seen);
  const pointed = useEffectEvent(() => Boolean(el?.matches(":hover, :focus-within")));

  useEffect(() => (el && enabled ? watchZone(el, aheadMargin(), setAhead) : undefined), [el, enabled]);
  useEffect(() => (el && enabled ? watchZone(el, KEEP_MARGIN, setKept) : undefined), [el, enabled]);
  useEffect(() => (el && enabled ? watchZone(el, "0px", setSeen) : undefined), [el, enabled]);
  useEffect(() => (out ? parked.park(() => setEvicted(true)) : undefined), [out]);
  useEffect(() => {
    if (enabled) holdWhileScrolling();
  }, [enabled]);
  useEffect(() => {
    if (!enabled || !near) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const t = queue.request(() => {
      setGranted(true);
      timer = setTimeout(() => t.free(), GIVE_UP);
    }, urgent());
    ticket.current = t;
    if (pointed()) t.wanted();
    return () => {
      clearTimeout(timer);
      t.free();
      ticket.current = undefined;
      setGranted(false);
    };
  }, [enabled, near, run]);
  useEffect(() => {
    if (seen) ticket.current?.hurry();
  }, [seen, near]);
  useEffect(() => {
    if (!el || !enabled) return;
    const want = (e: Event) => {
      if (e instanceof PointerEvent && e.pointerType === "touch") return;
      ticket.current?.wanted();
    };
    el.addEventListener("pointerenter", want);
    el.addEventListener("focusin", want);
    return () => {
      el.removeEventListener("pointerenter", want);
      el.removeEventListener("focusin", want);
    };
  }, [el, enabled]);

  const free = () => ticket.current?.free();
  const loaded = () => {
    const t = ticket.current;
    if (t?.isWanted()) setTimeout(t.free, WANTED_ALONE);
    else t?.free();
  };
  return { parked: out, on: enabled && near && granted, attach: setEl, ready: free, loaded };
}
