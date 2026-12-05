"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { type Filter, type FilterMode, filterSearch, parseFilter } from "@/lib/filters";

const CHANGED = "quire:filter";

const subscribe = (notify: () => void) => {
  window.addEventListener("popstate", notify);
  window.addEventListener(CHANGED, notify);
  return () => {
    window.removeEventListener("popstate", notify);
    window.removeEventListener(CHANGED, notify);
  };
};

export function useFilterRoute() {
  const search = useSyncExternalStore(
    subscribe,
    () => window.location.search,
    () => "",
  );
  const filter = useMemo(() => parseFilter(search), [search]);

  const setFilter = useCallback((next: Filter, mode: FilterMode) => {
    const query = filterSearch(next, mode);
    if (query === window.location.search) return;
    window.history.pushState(null, "", window.location.pathname + query);
    window.dispatchEvent(new Event(CHANGED));
  }, []);

  return [filter, setFilter] as const;
}
