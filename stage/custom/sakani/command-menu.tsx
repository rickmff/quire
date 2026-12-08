import { useState } from "react";
import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { CommandMenu, CommandMenuTrigger } from "@sakaniui/react";
import { IconCreditCard, IconPlus } from "@sakaniui/react/icons";

export default function CommandMenuDemo() {
  const [open, setOpen] = useState(true);
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
      <CommandMenuTrigger onClick={() => setOpen(true)} />
      <CommandMenu
        open={open}
        onOpenChange={setOpen}
        scopes={[
          { value: "all", label: "All" },
          { value: "pages", label: "Pages" },
          { value: "people", label: "People" },
        ]}
        groups={[
          {
            id: "recent",
            label: "Recent",
            items: [
              {
                id: "q4",
                type: "file",
                label: "Q4 revenue report.pdf",
                description: "Finance / Reports",
                meta: "Edited 2h ago",
              },
              {
                id: "amara",
                type: "person",
                label: "Amara Chen",
                description: "Product designer",
                avatar: { initials: "AC", status: "online" },
              },
              { id: "billing", type: "page", label: "Billing settings", icon: IconCreditCard },
            ],
          },
          {
            id: "actions",
            label: "Suggested",
            items: [{ id: "create", type: "action", label: "Create project", icon: IconPlus, shortcut: ["⌘", "N"] }],
          },
        ]}
        workspace="Acme workspace"
      />
    </div>
  );
}
