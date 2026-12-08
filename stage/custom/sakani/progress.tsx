import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { Progress } from "@sakaniui/react";

export default function ProgressDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start", width: 320 }}>
      <Progress value={64} label="Upload progress" />
    </div>
  );
}
