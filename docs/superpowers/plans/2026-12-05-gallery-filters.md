# Gallery Filters Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the trigger chips above the gallery with a family row, a type row and an interaction menu, kept in the URL, with Effects selected by default on All libraries.

**Architecture:** Pure rules in `lib/filters.ts`. A `Filters` bar built from UI SDK Segmented Control and Select. `useFilterRoute` keeps the filter in the query string. `Gallery` applies it; `App` picks the mode per view.

**Tech Stack:** Next.js 16, React 19, `@ui-sdk/react`, Tailwind, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-05-gallery-filters-design.md`

## Global Constraints

- No code comments (`npm run check:comments`).
- Repo docs in English.
- UI controls come from `@ui-sdk/react/<entry>`; every control has a name.
- Type ids, families and `classify` do not change.
- Finish with `npm run check` and `npm run build`.

## Review Focus

- A URL names a family with no items in view (`?family=ai` on a library with no AI): the bar falls back, the grid is not empty.
- A URL names a type outside its family (`?family=input&type=hero`): the type is dropped.
- Search on All libraries with no match in the selected family: the selection moves to a family that has matches.
- A view with one family only: the family row hides, the type row still works.
- Changing view (sidebar) clears the filter; Back restores the previous one.

---

### Task 1: Filter rules

**Files:** Create `lib/filters.ts`, `lib/filters.test.ts`.

**Produces:**

```ts
type Filter = { family: string | null; type: string | null; interaction: string | null };
type FilterMode = "required" | "optional" | "none";
type Facet = { id: string; name: string; count: number };
const DEFAULT_FAMILY = "Effect";
const NO_FILTER: Filter;
const INTERACTIONS: { id: string; name: string }[];   // hover, click, scroll, drag
familyFacets(items): Facet[]                           // by count, Other last
typeFacets(items, family): Facet[]                     // by count
interactionFacets(items): Facet[]
resolveFilter(raw: Filter, items, mode: FilterMode): Filter
applyFilter(items, filter: Filter): items
parseFilter(search: string): Filter
filterSearch(filter: Filter, mode: FilterMode): string // "" or "?family=…"
```

- [ ] Tests: counts and order; default is Effect when required and present, else the largest family; each Review Focus fallback; `parseFilter(filterSearch(f))` round trip; the default family is left out of the URL in `required` mode.
- [ ] Implement, run `npx vitest run lib/filters.test.ts`, commit.

### Task 2: The bar

**Files:** Create `components/gallery/Filters.tsx`, `components/gallery/Filters.test.tsx`.

**Produces:** `<Filters items filter mode onChange />`, where `filter` is already resolved. Family row: Segmented Control named "Family", with an All item in `optional` mode, hidden in `none` mode or with fewer than two families. Type row: Segmented Control named "Type", with All first, shown when the family has two or more types. Interaction: Select named "Interaction", with "Any interaction" first, shown when two or more interactions exist in the family and type in view.

- [ ] Tests: renders counts; choosing a family calls `onChange` with `type: null`; arrow keys move the choice; the agent test from the UI SDK skill (an agent chooses Inputs by name).
- [ ] Implement, run the test file, commit.

### Task 3: Wire it

**Files:** Create `components/app/useFilterRoute.ts`. Modify `components/gallery/Gallery.tsx`, `components/App.tsx`, `components/app/useGalleryData.ts`, `e2e/gallery.spec.ts`, `docs/architecture.md`, `AGENTS.md`, `CHANGELOG.md` when present.

- [ ] `useFilterRoute(): [Filter, (f: Filter, mode: FilterMode) => void]` reads `window.location.search` through `useSyncExternalStore` (popstate plus its own event) and writes with `history.pushState`.
- [ ] `Gallery` takes `filter`, `filterMode`, `onFilter`; drops its trigger state; resolves, applies, renders `Filters`.
- [ ] `App` passes mode `required` for `libraries`, `optional` for a `site:` view with no group, `none` otherwise.
- [ ] `useGalleryData`: the `libraries` view returns `galleryItems` as is.
- [ ] e2e: All libraries opens with Effects checked; choosing Inputs then Buttons sets `?family=input&type=button`; Back returns to Inputs.
- [ ] `npm run check`, `npm run build`, e2e for the gallery spec, commit.
