import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { Button, Toaster, toast } from "@sakaniui/react";

export default function SonnerDemo() {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
      <Button onClick={() => toast("Event has been created")}>Show toast</Button>
      <Toaster />
    </div>
  );
}
