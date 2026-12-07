import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { ThinkingLoader } from "@sakaniui/react";

export default function ThinkingLoaderDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start" }}>
      <ThinkingLoader />
      <ThinkingLoader label="Searching the web" />
    </div>
  );
}
