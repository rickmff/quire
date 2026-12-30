"use client";

import { useSyncExternalStore } from "react";
import { STAGE_ORIGIN, stageFrame } from "@/lib/stage";

export const PING_EVERY = 1500;
export const DEAD_AFTER = 6000;
export const RESTART_GAP = 30000;

export type PulseHost = {
  now: () => number;
  visible: () => boolean;
  every: (ms: number, run: () => void) => () => void;
  open: (onPong: (id: number) => void) => { ping: (id: number) => void; close: () => void };
  onVisible: (run: () => void) => () => void;
};

export function stagePulse(host: PulseHost, onDead: () => void) {
  let id = 0;
  let heard = host.now();
  let restarted = -Infinity;
  let alive = false;
  const hear = (pong: number) => {
    if (pong !== id) return;
    alive = true;
    heard = host.now();
  };
  let link = host.open(hear);
  const beat = () => {
    if (!host.visible()) return;
    const now = host.now();
    if (alive && now - heard > DEAD_AFTER && now - restarted > RESTART_GAP) {
      alive = false;
      restarted = heard = now;
      link.close();
      link = host.open(hear);
      onDead();
    }
    link.ping(++id);
  };
  const stopBeat = host.every(PING_EVERY, beat);
  const stopVisible = host.onVisible(() => {
    heard = host.now();
    link.ping(++id);
  });
  return () => {
    stopBeat();
    stopVisible();
    link.close();
  };
}

function browserHost(): PulseHost {
  const frame = () => stageFrame(STAGE_ORIGIN, location.origin);
  return {
    now: () => performance.now(),
    visible: () => document.visibilityState === "visible",
    every: (ms, run) => {
      const t = setInterval(run, ms);
      return () => clearInterval(t);
    },
    onVisible: (run) => {
      const on = () => {
        if (document.visibilityState === "visible") run();
      };
      document.addEventListener("visibilitychange", on);
      return () => document.removeEventListener("visibilitychange", on);
    },
    open: (onPong) => {
      const { src, sandbox, trusts } = frame();
      const el = document.createElement("iframe");
      el.src = src("/stage/pulse.html");
      el.setAttribute("sandbox", sandbox);
      el.setAttribute("aria-hidden", "true");
      el.tabIndex = -1;
      el.title = "";
      el.style.cssText = "position:fixed;width:0;height:0;border:0;visibility:hidden;pointer-events:none";
      document.body.appendChild(el);
      const on = (e: MessageEvent) => {
        if (!trusts(e.origin) || e.source !== el.contentWindow) return;
        if (e.data?.source === "quire-stage" && e.data.event === "pong") onPong(e.data.id);
      };
      addEventListener("message", on);
      return {
        ping: (id) => el.contentWindow?.postMessage({ source: "quire", event: "ping", id }, "*"),
        close: () => {
          removeEventListener("message", on);
          el.remove();
        },
      };
    },
  };
}

let run = 0;
const listeners = new Set<() => void>();
let stop: (() => void) | undefined;
function subscribe(listener: () => void) {
  listeners.add(listener);
  stop ??= stagePulse(browserHost(), () => {
    run++;
    listeners.forEach((l) => l());
  });
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    stop?.();
    stop = undefined;
  };
}

export function useStageRun() {
  return useSyncExternalStore(
    subscribe,
    () => run,
    () => 0,
  );
}
