import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { Avatar, Breadcrumb, TopBar } from "@sakaniui/react";

export default function TopBarDemo() {
  return (
    <div style={{ width: 720 }}>
      <TopBar
        type="breadcrumb"
        left={<Breadcrumb items={[{ label: "Database", href: "#" }, { label: "Leads" }]} />}
        account={<Avatar size="sm" initials="JD" />}
        hasUnread
      />
    </div>
  );
}
