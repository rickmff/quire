# Gallery filters by family and type

## Intent

The chips above the gallery filtered by "trigger" (Hover, Click & tap, State change, Ambient loop and five
more). Triggers are regex guesses over a component's name and description. On the 414 catalog components,
92 match no trigger, "State change" (102) and "Ambient loop" (103) catch almost anything, and "Typing & text"
and "Ambient loop" repeat the Text effect and Background types. The owner asked for a better system and for
All libraries to always open with one filter selected.

## Goals

- Filter by what a component is: one row of families, one row of the selected family's types, with counts.
- All libraries always has a family selected. The default is Effects, the largest family.
- A library's page uses the same bar and starts on All.
- Interaction stays as a secondary menu with the four reliable triggers: Hover, Click, Scroll, Drag.
- The filter lives in the URL (`?family=input&type=button&interaction=hover`), so links and Back work.

## Non-goals

- No change to type ids, families, `classify`, the catalog build, the MCP or the sidebar.
- `triggers` stay in the catalog data and in `search_components`; only the gallery stops showing five of them.
- No filter by engine or tech: `engine` is empty for every component and `tech` is Motion for 246 of 249.

## Approaches

1. Families, then types (picked by the owner on 2026-12-05). Ten families cover every component; the second
   row keeps the 31 types that hold three components or fewer out of the first row.
2. One row with the twelve largest types and a More menu. Rejected: 39 types hide behind More.
3. Keep triggers and drop the noisy five. Rejected: 92 components have no trigger, and types stay unreachable
   from the top of the gallery.

## Design

- `lib/filters.ts` holds the rules with no markup: facet counts, the default, validation of a filter against
  the items in view, applying it, and reading and writing the query string.
- `components/gallery/Filters.tsx` draws the bar: two UI SDK Segmented Controls (families, types) and a UI SDK
  Select (interaction).
- `components/app/useFilterRoute.ts` keeps the filter in the query string through `useSyncExternalStore`.
- `Gallery` takes the filter and applies it; `App` decides the mode per view: `required` on All libraries,
  `optional` on a library's page, `none` elsewhere (Starred, a type view, a library's group), where only the
  interaction menu shows.
- A filter that names a family or type with no items in view falls back: to the default family when one is
  required, else to All. Search therefore never leaves the grid empty behind a stale chip.
- All libraries lists the starred items first, then the catalog dealt across libraries, in place of the
  order by group.
