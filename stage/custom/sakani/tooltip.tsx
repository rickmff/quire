import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { IconButton, Tooltip } from "@sakaniui/react";
import { IconTrash } from "@sakaniui/react/icons";

export default function TooltipDemo() {
  return (
    <Tooltip title="Delete this lead">
      <IconButton icon={IconTrash} variant="ghost" aria-label="Delete" />
    </Tooltip>
  );
}
