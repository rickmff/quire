import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { FilterChip } from "@sakaniui/react";

export default function FilterChipDemo() {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
      <FilterChip type="default">Status</FilterChip>
      <FilterChip type="active" onRemove={() => {}}>
        Status: Active
      </FilterChip>
      <FilterChip type="add">Add filter</FilterChip>
    </div>
  );
}
