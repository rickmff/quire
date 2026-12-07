import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { Combobox } from "@sakaniui/react";

const options = [
  { value: "us", label: "United States" },
  { value: "uk", label: "United Kingdom" },
  { value: "ng", label: "Nigeria" },
];

export default function ComboboxDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start", width: 300 }}>
      <Combobox label="Country" placeholder="Search countries…" options={options} />
    </div>
  );
}
