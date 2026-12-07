import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { Badge } from "@sakaniui/react";

export default function BadgeDemo() {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
      <Badge variant="accent">New</Badge>
      <Badge variant="success">Active</Badge>
      <Badge variant="warning" emphasis="subtle">
        Pending
      </Badge>
      <Badge variant="danger" emphasis="subtle">
        Failed
      </Badge>
    </div>
  );
}
