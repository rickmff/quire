import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { Button } from "@sakaniui/react";
import { IconDownload } from "@sakaniui/react/icons";

export default function ButtonDemo() {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
      <Button variant="primary">Get started</Button>
      <Button variant="secondary">Secondary</Button>
      <Button variant="ghost">Ghost</Button>
      <Button variant="outline" leftIcon={<IconDownload size={16} />}>
        Download
      </Button>
    </div>
  );
}
