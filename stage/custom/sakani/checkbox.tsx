import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { Checkbox } from "@sakaniui/react";

export default function CheckboxDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start" }}>
      <Checkbox label="Email me about product updates" defaultChecked />
      <Checkbox label="Weekly digest" description="A summary every Monday." />
      <Checkbox label="Disabled" disabled />
    </div>
  );
}
