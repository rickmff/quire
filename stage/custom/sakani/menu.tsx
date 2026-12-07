import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { Menu, MenuItem } from "@sakaniui/react";
import { IconCopy, IconDownload, IconPencil, IconTrash } from "@sakaniui/react/icons";

export default function MenuDemo() {
  return (
    <Menu aria-label="Row actions">
      <MenuItem icon={<IconPencil size={16} />} shortcut="⌘E">
        Edit
      </MenuItem>
      <MenuItem icon={<IconCopy size={16} />} shortcut="⌘D">
        Duplicate
      </MenuItem>
      <MenuItem icon={<IconDownload size={16} />}>Export</MenuItem>
      <MenuItem icon={<IconTrash size={16} />} state="destructive">
        Delete
      </MenuItem>
    </Menu>
  );
}
