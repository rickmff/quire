"use client";

import {
  memo,
  startTransition,
  useCallback,
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { CatalogLibrary } from "@/lib/catalog/schema";
import { type GalleryItem } from "@/lib/useCatalog";
import { typeById } from "@/lib/types";
import { triggerById } from "@/lib/motion";
import { type Filter, type FilterMode, NO_FILTER, applyFilter, resolveFilter } from "@/lib/filters";
import { Filters, type LibraryOption } from "@/components/gallery/Filters";
import StarIcon from "@/components/StarIcon";
import { Tip } from "@/components/ui/tooltip";
import { deal } from "@/lib/deal";
import { agentText } from "@/lib/agentText";
import { useCardLive } from "@/components/gallery/useCardLive";
import { useLiveMount } from "@/components/gallery/useLiveMount";
import { prefersReducedMotion, useReducedMotion } from "@/lib/media";
import type { Picked } from "@/components/gallery/types";
import { LiveDemo, Preview } from "@/components/gallery/Preview";
import { VariantsMenu } from "@/components/gallery/VariantsMenu";
import { AgentButton, OpenDetails } from "@/components/gallery/CardButtons";
import { keepFrames } from "@/components/gallery/keepFrames";

const PAGE = 24;
export function Gallery({
  items,
  facets,
  listKey,
  title,
  about,
  libraries,
  onOpen,
  empty,
  sections,
  onSite,
  onStar,
  tools,
  intro,
  onDeal,
  onAgent,
  agentAll,
  filter = NO_FILTER,
  filterMode = "none",
  onFilter,
  libraryOptions,
  library,
  onLibrary,
}: {
  items: GalleryItem[];
  facets: { type: string; triggers: string[] }[];
  listKey: string;
  title: string;
  about?: string;
  libraries: CatalogLibrary[];
  onOpen: (item: GalleryItem) => void;
  empty?: React.ReactNode;
  sections?: { key: string; name: string; items: GalleryItem[] }[];
  onSite?: (key: string) => void;
  onStar?: (item: GalleryItem) => void;
  tools?: (item: GalleryItem) => React.ReactNode;
  intro?: boolean;
  onDeal?: (ms: number) => void;
  onAgent?: (text: string) => void;
  agentAll?: { label: string; onCopy: (items: GalleryItem[]) => void };
  filter?: Filter;
  filterMode?: FilterMode;
  onFilter?: (filter: Filter, mode: FilterMode) => void;
  libraryOptions?: LibraryOption[];
  library?: string | null;
  onLibrary?: (key: string | null) => void;
}) {
  const active = useMemo(() => resolveFilter(filter, facets, filterMode), [filter, facets, filterMode]);
  const activeKey = JSON.stringify(active);
  const [list, setList] = useState({ listKey, facets, id: 0 });
  const listId = list.listKey === listKey && list.facets === facets ? list.id : list.id + 1;
  if (listId !== list.id) setList({ listKey, facets, id: listId });
  const lagging = useDeferredValue(`${listId} ${activeKey}`);
  const shownKey = lagging.startsWith(`${listId} `) ? lagging.slice(`${listId} `.length) : activeKey;
  const shownFilter = useMemo<Filter>(() => JSON.parse(shownKey), [shownKey]);
  const filtered = useMemo(() => applyFilter(items, shownFilter), [items, shownFilter]);
  const [shown, setShown] = useState(PAGE);
  const pageKey = `${listKey}\n${shownKey}`;
  const [pagedFor, setPagedFor] = useState(pageKey);
  if (pagedFor !== pageKey) {
    setPagedFor(pageKey);
    setShown(PAGE);
  }
  const more = useRef<HTMLDivElement>(null);

  const libName = useMemo(() => new Map(libraries.map((l) => [l.id, l.name])), [libraries]);
  const nameOf = (i: GalleryItem) => i.site ?? libName.get(i.library) ?? i.library;

  const root = useRef<HTMLElement>(null);
  const before = useRef<{ rects: Map<string, DOMRect>; y: number } | null>(null);
  const latestStar = useRef(onStar);
  useLayoutEffect(() => {
    latestStar.current = onStar;
  });
  const starWithMotion = useCallback((i: GalleryItem) => {
    const rects = new Map<string, DOMRect>();
    root.current
      ?.querySelectorAll<HTMLElement>("[data-card]")
      .forEach((el) => rects.set(el.dataset.card!, el.getBoundingClientRect()));
    before.current = { rects, y: window.scrollY };
    latestStar.current?.(i);
  }, []);
  useLayoutEffect(() => {
    const prev = before.current;
    before.current = null;
    if (!prev || !root.current) return;
    if (window.scrollY !== prev.y) window.scrollTo({ top: prev.y, behavior: "instant" });
    if (prefersReducedMotion()) return;
    const easing = "cubic-bezier(.2,.8,.2,1)";
    const height = window.innerHeight;
    const seen = (r: DOMRect | undefined) => Boolean(r && r.bottom > 0 && r.top < height);
    const cards = [...root.current.querySelectorAll<HTMLElement>("[data-card]")].map((el) => ({
      el,
      was: prev.rects.get(el.dataset.card!),
      now: el.getBoundingClientRect(),
    }));
    for (const { el, was, now } of cards) {
      if (!seen(now) && !seen(was)) continue;
      if (!was) {
        el.animate(
          [
            { opacity: 0, transform: "scale(.96)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 320, easing },
        );
        continue;
      }
      const dx = was.left - now.left;
      const dy = was.top - now.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
      const duration = Math.min(700, 380 + Math.hypot(dx, dy) * 0.25);
      el.style.position = "relative";
      el.style.zIndex = "2";
      el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], { duration, easing }).onfinish =
        () => {
          el.style.position = "";
          el.style.zIndex = "";
        };
    }
  }, [items]);

  const dealtRef = useRef(false);
  useLayoutEffect(() => {
    if (!intro || dealtRef.current || !root.current?.querySelector("[data-card]")) return;
    dealtRef.current = true;
    onDeal?.(deal(root.current));
  }, [intro, items, sections, onDeal]);

  useEffect(() => {
    const el = more.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (e) => e[0].isIntersecting && startTransition(() => setShown((n) => n + PAGE)),
      {
        rootMargin: "800px",
      },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [filtered.length]);

  return (
    <section ref={root}>
      <div
        data-chrome
        style={{ "--d": "120ms" } as React.CSSProperties}
        className={`sticky top-14 z-[9] -mx-4 mb-5 bg-bg/90 px-4 backdrop-blur-md md:mx-0 md:px-0 ${libraryOptions ? "pt-3" : ""}`}
      >
        {libraryOptions ? (
          <h1 className="sr-only">
            {title} {filtered.length || ""}
          </h1>
        ) : (
          <div className="flex h-12 items-center justify-between gap-3">
            <div className="flex min-w-0 items-baseline gap-3">
              <h1 className="flex shrink-0 items-baseline gap-2">
                <span className="font-medium">{title}</span>
                <span className="text-faint tabular-nums">{filtered.length || ""}</span>
              </h1>
              {about && <p className="min-w-0 truncate text-[13px] text-faint">{about}</p>}
            </div>
            {agentAll && filtered.length > 0 && (
              <Tip label="Copy a brief that asks your agent to build a page with these components">
                <button
                  type="button"
                  onClick={() => agentAll.onCopy(filtered)}
                  className="btn btn-secondary btn-sm shrink-0"
                >
                  {agentAll.label}
                </button>
              </Tip>
            )}
          </div>
        )}

        <Filters
          items={facets}
          filter={active}
          mode={filterMode}
          onChange={(f) => onFilter?.(f, filterMode)}
          libraries={libraryOptions}
          library={library}
          onLibrary={onLibrary}
        />
      </div>

      {sections && !active.interaction ? (
        <div className="flex flex-col gap-12">
          {sections.map((sec, at) => (
            <section key={sec.key}>
              <button
                data-chrome
                style={{ "--d": "160ms" } as React.CSSProperties}
                onClick={() => onSite?.(sec.key)}
                className="group mb-3 flex items-baseline gap-2 text-left"
              >
                <span className="font-medium">{sec.name}</span>
                <span className="text-faint tabular-nums">{sec.items.length}</span>
                <span className="text-[12px] text-faint opacity-0 transition group-hover:opacity-100">View all</span>
              </button>
              <div data-grid ref={keepFrames} className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {sec.items.slice(0, 4).map((i, n) => (
                  <div key={i.id} className={n === 3 ? "xl:hidden" : undefined}>
                    <ComponentCard
                      item={i}
                      first={at === 0 && n < 3}
                      site={nameOf(i)}
                      onOpen={onOpen}
                      onStar={onStar && starWithMotion}
                      tools={tools?.(i)}
                      onAgent={onAgent}
                    />
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        (empty ?? <p className="pt-16 text-center text-muted">Nothing here yet.</p>)
      ) : (
        <div data-grid ref={keepFrames} className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.slice(0, shown).map((i, n) => (
            <ComponentCard
              key={i.id}
              item={i}
              first={n < FIRST_SCREEN}
              site={nameOf(i)}
              onOpen={onOpen}
              onStar={onStar && starWithMotion}
              tools={tools?.(i)}
              onAgent={onAgent}
            />
          ))}
        </div>
      )}
      {shown < filtered.length && <div ref={more} className="h-24" />}
    </section>
  );
}
const FIRST_SCREEN = 6;
const ComponentCard = memo(function ComponentCard({
  item,
  first,
  site,
  onOpen,
  onStar,
  tools,
  onAgent,
}: {
  item: GalleryItem;
  first?: boolean;
  site: string;
  onOpen: (item: GalleryItem) => void;
  onStar?: (item: GalleryItem) => void;
  tools?: React.ReactNode;
  onAgent?: (text: string) => void;
}) {
  const starred = Boolean(item.saved);
  const [pop, setPop] = useState(false);
  const reduce = useReducedMotion();
  const hover = useCardLive(Boolean(item.live) && reduce);
  const always = useLiveMount(Boolean(item.live) && !reduce);
  const live = reduce ? hover : always;
  const { attach: attachHover } = hover;
  const { attach: attachAlways } = always;
  const attach = useCallback(
    (el: HTMLElement | null) => {
      attachHover(el);
      attachAlways(el);
    },
    [attachHover, attachAlways],
  );
  const [picked, setPicked] = useState<Picked>({});
  return (
    <article
      ref={attach}
      data-card={item.id}
      className="group pop relative aspect-[16/10] [contain-intrinsic-size:auto_300px] [content-visibility:auto]"
    >
      <div className="absolute inset-0">
        <div className="absolute inset-x-0 top-0 h-full transition-[height] duration-300 ease-[cubic-bezier(.2,.8,.2,1)] group-hover:h-[calc(100%-3.75rem)] group-has-[:focus-visible]:h-[calc(100%-3.75rem)] motion-reduce:transition-none [@media(hover:none)]:h-[calc(100%-3.75rem)]">
          <div className="relative block size-full overflow-hidden rounded-lg bg-hover ring-1 ring-line ring-inset">
            <Preview item={item} site={site} first={first} />
            {live.on && item.live && (
              <LiveDemo
                live={item.live}
                title={item.title}
                card
                picked={picked}
                onReady={live.ready}
                onLoad={always.loaded}
                parked={!reduce && always.parked}
              />
            )}
          </div>
          {item.live?.variants && (
            <VariantsMenu
              groups={item.live.variants}
              picked={picked}
              onPick={setPicked}
              onOpenChange={reduce ? hover.hold : undefined}
            />
          )}
          <OpenDetails onClick={() => onOpen(item)} />
          {onStar && (
            <Tip label={starred ? "Remove from Starred" : "Star"}>
              <button
                type="button"
                data-star
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setPop(!starred);
                  onStar(item);
                }}
                onPointerDown={(e) => e.stopPropagation()}
                aria-pressed={starred}
                aria-label={starred ? `Remove ${item.title} from Saved` : `Save ${item.title}`}
                onAnimationEnd={() => setPop(false)}
                className={`absolute top-2 right-2 z-10 flex size-7 items-center justify-center rounded-md bg-bg/80 shadow-sm ring-1 ring-line backdrop-blur-sm transition hover:bg-bg focus-visible:opacity-100 [@media(hover:none)]:opacity-100 ${
                  starred ? "opacity-100" : "text-muted opacity-0 group-hover:opacity-100 hover:text-[#F59F00]"
                } ${pop ? "star-pop" : ""}`}
              >
                <StarIcon filled={starred} />
              </button>
            </Tip>
          )}
          {starred && tools}
        </div>
        <div
          data-meta
          className="absolute inset-x-0 bottom-0 flex h-[3.75rem] translate-y-1 flex-col justify-end px-0.5 opacity-0 transition duration-300 ease-[cubic-bezier(.2,.8,.2,1)] group-hover:translate-y-0 group-hover:opacity-100 group-has-[:focus-visible]:translate-y-0 group-has-[:focus-visible]:opacity-100 motion-reduce:translate-y-0 motion-reduce:transition-none [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="min-w-0 truncate first-letter:uppercase">{item.title}</span>
            {onAgent && <AgentButton onClick={() => onAgent(agentText(item, site))} />}
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-3">
            <p className="min-w-0 truncate text-[12px] text-faint">
              {[...new Set([typeById(item.type).name, ...item.triggers.map((t) => triggerById(t)?.name ?? t)])].join(
                " · ",
              )}
            </p>
            <span className="shrink-0 text-[12px] text-faint">{site}</span>
          </div>
        </div>
      </div>
    </article>
  );
});
