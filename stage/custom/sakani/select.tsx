import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { Select } from "@sakaniui/react";

const options = [
  { label: "Nigeria", value: "NG" },
  { label: "United States", value: "US" },
  { label: "United Kingdom", value: "GB" },
];

export default function SelectDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start", width: 300 }}>
      <Select label="Country" placeholder="Select a country" options={options} />
    </div>
  );
}
