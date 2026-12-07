import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import {
  Sidebar,
  SidebarDivider,
  SidebarFooter,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarItem,
  SidebarPromo,
  SidebarSearch,
  SidebarSubItem,
} from "@sakaniui/react";
import { IconLayoutGrid, IconMail, IconSettings, IconUsers } from "@sakaniui/react/icons";

export default function SidebarDemo() {
  return (
    <Sidebar>
      <SidebarHeader type="workspace" title="Sakani" subtitle="Pro plan" logo="S" />
      <SidebarSearch placeholder="Search…" />
      <SidebarGroupLabel>Overview</SidebarGroupLabel>
      <SidebarItem icon={IconLayoutGrid} label="Dashboard" active />
      <SidebarItem icon={IconMail} label="Inbox" badge="12" />
      <SidebarItem icon={IconUsers} label="Contacts" hasSubmenu />
      <SidebarSubItem label="All contacts" active />
      <SidebarSubItem label="Segments" />
      <SidebarDivider />
      <SidebarItem icon={IconSettings} label="Settings" />
      <SidebarPromo
        type="upgrade"
        title="Upgrade to Pro"
        description="Unlimited seats and advanced reporting."
        ctaLabel="Upgrade"
      />
      <SidebarFooter type="user-menu" title="Jamie Doe" subtitle="jamie@acme.com" avatarInitials="JD" />
    </Sidebar>
  );
}
