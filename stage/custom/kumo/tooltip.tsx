import "@cloudflare/kumo/styles/standalone";
import { Tooltip, TooltipProvider, Button } from "@cloudflare/kumo";
import { Info, PlusIcon, TranslateIcon } from "@phosphor-icons/react";
function TooltipHeroDemo() {
  return (
    <TooltipProvider>
      <Tooltip content="Add new item" render={<Button shape="square" icon={PlusIcon} aria-label="Add new item" />} />
    </TooltipProvider>
  );
}
document.documentElement.dataset.mode = document.documentElement.classList.contains("dark") ? "dark" : "light";
export default TooltipHeroDemo;
