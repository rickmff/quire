import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { Button, Popover } from "@sakaniui/react";

export default function PopoverDemo() {
  return (
    <Popover
      trigger={
        <Button variant="secondary" size="sm">
          Share
        </Button>
      }
      title="Share this board"
      description="Anyone with the link can view it."
    />
  );
}
