import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { Button, Card } from "@sakaniui/react";

export default function CardDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start", width: 360 }}>
      <Card
        title="Upgrade to Pro"
        description="Unlock every block and priority support."
        actions={<Button variant="primary">Upgrade</Button>}
      >
        Get unlimited components, private support, and early access to new blocks.
      </Card>
    </div>
  );
}
