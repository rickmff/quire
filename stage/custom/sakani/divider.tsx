import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { Divider, RichSeparator } from "@sakaniui/react";

export default function DividerDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start", width: 360 }}>
      <p>Account</p>
      <Divider />
      <RichSeparator label="or continue with" />
    </div>
  );
}
