import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { IconButton } from "@sakaniui/react";
import { IconBell, IconSettings, IconTrash } from "@sakaniui/react/icons";

export default function IconButtonDemo() {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
      <IconButton icon={IconSettings} aria-label="Settings" />
      <IconButton icon={IconBell} variant="ghost" aria-label="Notifications" />
      <IconButton icon={IconTrash} variant="secondary" aria-label="Delete" />
    </div>
  );
}
