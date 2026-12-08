import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { Alert } from "@sakaniui/react";

export default function AlertDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start", width: 420 }}>
      <Alert
        color="info"
        title="New version available"
        description="Sakani 0.3 adds the Billing block group and dark-mode fixes."
      />
      <Alert color="success" title="Changes saved" description="Your workspace settings are up to date." />
    </div>
  );
}
