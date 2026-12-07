import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { Label } from "@sakaniui/react";

export default function LabelDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start" }}>
      <Label htmlFor="workspace" required>
        Workspace name
      </Label>
      <input id="workspace" defaultValue="Acme" />
    </div>
  );
}
