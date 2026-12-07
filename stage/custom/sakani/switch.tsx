import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { Switch } from "@sakaniui/react";

export default function SwitchDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start" }}>
      <Switch label="Dark mode" defaultChecked />
      <Switch variant="stretch" label="Stretch" />
      <Switch label="Disabled" disabled />
    </div>
  );
}
