import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { ListItem } from "@sakaniui/react";

export default function ListItemDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start", width: 360 }}>
      <ListItem title="Q3 forecast" description="Updated 2 hours ago" />
      <ListItem title="Hiring plan" description="Updated yesterday" />
    </div>
  );
}
