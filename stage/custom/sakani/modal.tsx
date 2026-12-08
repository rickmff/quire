import { useState } from "react";
import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { Button, Modal } from "@sakaniui/react";

export default function ModalDemo() {
  const [open, setOpen] = useState(true);
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
      <Button onClick={() => setOpen(true)}>Rename workspace</Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Rename workspace"
        description="Everyone on the team will see the new name."
        confirmLabel="Save"
        onConfirm={() => setOpen(false)}
      />
    </div>
  );
}
