"use client";

import { FRAME_POOL, USER_ADDS } from "@/lib/features";
import { framePool, poolKey, swapMessage } from "@/components/gallery/framePool";
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import type { LiveDemo as Live } from "@/lib/catalog/schema";
import { type GalleryItem } from "@/lib/useCatalog";
import { useCaptureAvailable } from "@/lib/useCatalog";
import { typeById } from "@/lib/types";
import { variantQuery } from "@/components/gallery/variants";
import type { Picked } from "@/components/gallery/types";
import { STAGE_ORIGIN, stageFrame } from "@/lib/stage";
import { useStageRun } from "@/components/gallery/stagePulse";

const stage = () => stageFrame(STAGE_ORIGIN, typeof location === "undefined" ? "" : location.origin);

export function Preview({
  item,
  site,
  large,
  first,
}: {
  item: GalleryItem;
  site: string;
  large?: boolean;
  first?: boolean;
}) {
  return <PreviewImage key={item.preview} item={item} site={site} large={large} image={item.preview} first={first} />;
}
function PreviewImage({
  item,
  site,
  large,
  image,
  first,
}: {
  item: GalleryItem;
  site: string;
  large?: boolean;
  image?: string;
  first?: boolean;
}) {
  const [img, setImg] = useState(Boolean(image));
  if (img && image)
    return (
      <img
        src={image}
        alt=""
        loading={first ? "eager" : "lazy"}
        fetchPriority={first ? "high" : "auto"}
        draggable={false}
        onError={() => setImg(false)}
        className="size-full object-cover transition duration-500 ease-out group-hover:scale-[1.015]"
      />
    );
  return <Pending item={item} site={site} large={large} />;
}
function Pending({ item, site, large }: { item: GalleryItem; site: string; large?: boolean }) {
  const capture = useCaptureAvailable();
  return (
    <div className="flex size-full flex-col justify-between p-4">
      <span className="text-[11px] text-faint">{typeById(item.type).name}</span>
      <span
        className={`font-medium tracking-tight text-muted ${large ? "text-[28px]" : "text-[19px]"} leading-[1.1] line-clamp-3`}
      >
        {item.title}
      </span>
      <span className={`text-[11px] text-faint ${capture ? "animate-pulse" : ""}`}>
        {!USER_ADDS
          ? "No preview"
          : capture === false
            ? "No preview. Start the capture service to record one."
            : `Recording preview · ${site}`}
      </span>
    </div>
  );
}
export function LiveDemo({
  live,
  title,
  onEscape,
  onReady,
  onLoad,
  card,
  picked,
  parked,
}: {
  live: Live;
  title: string;
  onEscape?: () => void;
  onReady?: () => void;
  onLoad?: () => void;
  card?: boolean;
  picked?: Picked;
  parked?: boolean;
}) {
  const src = `${live.src}${card ? "&card=1" : ""}${variantQuery(live.variants, picked)}`;
  const run = useStageRun();
  return (
    <LiveFrame
      key={`${src}#${run}`}
      src={src}
      run={run}
      frame={live.frame}
      view={live.view}
      title={title}
      onEscape={onEscape}
      onReady={onReady}
      onLoad={onLoad}
      parked={parked}
    />
  );
}
let shared: ReturnType<typeof framePool> | undefined;
const pool = () => (shared ??= framePool());

function LiveFrame({
  src,
  run,
  frame,
  view,
  title,
  onEscape,
  onReady,
  onLoad,
  parked,
}: {
  src: string;
  run: number;
  frame: number[];
  view: number[];
  title: string;
  onEscape?: () => void;
  onReady?: () => void;
  onLoad?: () => void;
  parked?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const win = useRef<HTMLIFrameElement | null>(null);
  const shown = useRef(false);
  const [scale, setScale] = useState(0);
  const [ready, setReady] = useState(false);
  const [fresh, setFresh] = useState(false);
  const [x, y, w, h] = frame;
  const sized = scale > 0;
  const announceReady = useEffectEvent(() => onReady?.());
  const announceEscape = useEffectEvent(() => onEscape?.());
  const announceLoad = useEffectEvent(() => onLoad?.());
  const titled = useEffectEvent(() => `${title}, live demo`);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    setScale(el.clientWidth / w);
    const ro = new ResizeObserver(() => setScale(el.clientWidth / w));
    ro.observe(el);
    return () => ro.disconnect();
  }, [w]);
  useEffect(() => {
    const { trusts } = stage();
    const on = (e: MessageEvent) => {
      const el = win.current;
      if (!el || !trusts(e.origin) || e.source !== el.contentWindow || e.data?.source !== "quire-stage") return;
      if (e.data.event === "pool") pool().able(el);
      if (e.data.event === "missing") setFresh(true);
      if (e.data.event === "ready") {
        shown.current = true;
        setReady(true);
        announceReady();
      }
      if (e.data.event === "escape") announceEscape();
    };
    window.addEventListener("message", on);
    return () => window.removeEventListener("message", on);
  }, []);
  useLayoutEffect(() => {
    const host = slot.current;
    if (!sized || !host) return;
    const { src: stageSrc, sandbox, target } = stage();
    const key = poolKey(src, run);
    const pooled = FRAME_POOL && !fresh && pool().supported();
    let el = pooled ? pool().take(key, host) : undefined;
    let early: ReturnType<typeof setTimeout> | undefined;
    if (el) {
      el.contentWindow?.postMessage(swapMessage(src), target);
      early = setTimeout(() => announceLoad(), 0);
    } else {
      el = document.createElement("iframe");
      el.src = stageSrc(src);
      el.allow = "clipboard-write";
      el.setAttribute("sandbox", sandbox);
      el.className = "absolute top-0 left-0 origin-top-left border-0";
      host.appendChild(el);
    }
    const loaded = () => announceLoad();
    el.addEventListener("load", loaded);
    el.title = titled();
    shown.current = false;
    win.current = el;
    return () => {
      clearTimeout(early);
      el.removeEventListener("load", loaded);
      win.current = null;
      if (!(pooled && pool().give(key, el, shown.current, target))) el.remove();
    };
  }, [sized, src, run, fresh]);
  useLayoutEffect(() => {
    const el = win.current;
    if (!el) return;
    el.style.width = `${view[0]}px`;
    el.style.height = `${view[1]}px`;
    el.style.transform = `scale(${scale}) translate(${-x}px, ${-y}px)`;
    el.style.display = parked ? "none" : "";
  }, [sized, src, run, fresh, scale, x, y, view, parked]);

  return (
    <div
      ref={box}
      className={`absolute inset-0 overflow-hidden transition-opacity duration-150 ${ready ? "opacity-100" : "pointer-events-none opacity-0"}`}
    >
      <div
        ref={slot}
        className="absolute top-1/2 left-0 -translate-y-1/2"
        style={sized ? { width: w * scale, height: h * scale } : undefined}
      />
    </div>
  );
}
