"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { aheadMargin, watchZone } from "@/components/gallery/hooks";
import { liveQueue, type LiveTicket } from "@/components/gallery/liveQueue";

const LOADING = 3;
const GIVE_UP = 6000;
const queue = liveQueue(LOADING);

export function useLiveMount(enabled: boolean) {
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  const [near, setNear] = useState(false);
  const [seen, setSeen] = useState(false);
  const [granted, setGranted] = useState(false);
  const ticket = useRef<LiveTicket>(undefined);
  const urgent = useEffectEvent(() => seen);

  useEffect(() => (el && enabled ? watchZone(el, aheadMargin(), setNear) : undefined), [el, enabled]);
  useEffect(() => (el && enabled ? watchZone(el, "0px", setSeen) : undefined), [el, enabled]);
  useEffect(() => {
    if (!enabled || !near) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const t = queue.request(() => {
      setGranted(true);
      timer = setTimeout(() => t.free(), GIVE_UP);
    }, urgent());
    ticket.current = t;
    return () => {
      clearTimeout(timer);
      t.free();
      ticket.current = undefined;
      setGranted(false);
    };
  }, [enabled, near]);
  useEffect(() => {
    if (seen) ticket.current?.hurry();
  }, [seen, near]);

  const free = () => ticket.current?.free();
  return { on: enabled && near && granted, attach: setEl, ready: free, loaded: free };
}
