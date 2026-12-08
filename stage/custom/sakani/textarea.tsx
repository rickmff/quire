import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { Textarea } from "@sakaniui/react";

export default function TextareaDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start", width: 360 }}>
      <Textarea label="Release notes" placeholder="What changed in this version?" />
    </div>
  );
}
