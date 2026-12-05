"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { ADDRESS_CHANGED, type Filter, type FilterMode, filterSearch, parseFilter } from "@/lib/filters";

const subscribe = (notify: () => void) => {
  window.addEventListener("popstate", notify);
  window.addEventListener(ADDRESS_CHANGED, notify);
  return () => {
    window.removeEventListener("popstate", notify);
    window.removeEventListener(ADDRESS_CHANGED, notify);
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
    window.dispatchEvent(new Event(ADDRESS_CHANGED));
  }, []);

  return [filter, setFilter] as const;
}
