"use client";

import { useEffect, useRef, useState } from "react";
import { watchOnScreen } from "@/components/gallery/hooks";
import { liveQueue } from "@/components/gallery/liveQueue";

const LOADING = 3;
const GIVE_UP = 6000;
const queue = liveQueue(LOADING);

export function useLiveMount(enabled: boolean) {
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  const [near, setNear] = useState(false);
  const [granted, setGranted] = useState(false);
  const free = useRef<() => void>(undefined);

  useEffect(() => (el && enabled ? watchOnScreen(el, setNear) : undefined), [el, enabled]);
  useEffect(() => {
    if (!enabled || !near) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let release = () => {};
    release = queue.request(() => {
      setGranted(true);
      timer = setTimeout(() => release(), GIVE_UP);
    });
    free.current = release;
    return () => {
      clearTimeout(timer);
      release();
      free.current = undefined;
      setGranted(false);
    };
  }, [enabled, near]);

  return { on: enabled && near && granted, attach: setEl, ready: () => free.current?.() };
}
