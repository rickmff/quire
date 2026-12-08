import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { Kbd } from "@sakaniui/react";

export default function KbdDemo() {
  return (
    <span style={{ display: "flex", gap: 6, alignItems: "center" }}>
      Press <Kbd>⌘</Kbd>
      <Kbd>K</Kbd> to search
    </span>
  );
}
