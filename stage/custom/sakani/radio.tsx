import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { Radio } from "@sakaniui/react";

export default function RadioDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start" }}>
      <Radio name="plan" label="Starter" defaultChecked />
      <Radio name="plan" label="Growth" />
      <Radio name="plan" label="Enterprise" />
    </div>
  );
}
