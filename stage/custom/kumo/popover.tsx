import "@cloudflare/kumo/styles/standalone";
import { useState, useRef } from "react";
import { Popover, Button } from "@cloudflare/kumo";
import { BellIcon, DotsThree } from "@phosphor-icons/react";
function PopoverHeroDemo() {
  return (
    <Popover.Root>
      <Popover.Trigger render={<Button shape="square" icon={BellIcon} aria-label="Notifications" />} />
      <Popover.Portal>
        <Popover.Positioner>
          <Popover.Popup>
            <Popover.Arrow />
            <Popover.Title>Notifications</Popover.Title>
            <Popover.Description>You are all caught up. Good job!</Popover.Description>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
document.documentElement.dataset.mode = document.documentElement.classList.contains("dark") ? "dark" : "light";
export default PopoverHeroDemo;
