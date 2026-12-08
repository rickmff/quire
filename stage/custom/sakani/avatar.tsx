import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { Avatar, AvatarGroup } from "@sakaniui/react";

export default function AvatarDemo() {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
      <Avatar initials="SO" size="lg" />
      <Avatar initials="AC" />
      <AvatarGroup max={3} avatars={[{ initials: "AC" }, { initials: "DO" }, { initials: "PR" }, { initials: "JD" }]} />
    </div>
  );
}
