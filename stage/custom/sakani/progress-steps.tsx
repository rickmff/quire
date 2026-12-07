import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { ProgressItem, ProgressStat } from "@sakaniui/react";

export default function ProgressStepsDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start", width: 380 }}>
      <ProgressItem step={1} title="Create your account" completed />
      <ProgressItem step={2} title="Invite your team" description="At least one teammate" />
      <ProgressItem step={3} title="Connect a data source" isLast />
      <ProgressStat label="Storage" value="6.2 of 10 GB" progress={62} />
    </div>
  );
}
