import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { Input } from "@sakaniui/react";
import { IconMail } from "@sakaniui/react/icons";

export default function InputDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start", width: 320 }}>
      <Input label="Email" placeholder="you@example.com" leadingIcon={<IconMail size={16} />} />
      <Input label="Workspace" defaultValue="acme" description="Used in your workspace URL." />
    </div>
  );
}
