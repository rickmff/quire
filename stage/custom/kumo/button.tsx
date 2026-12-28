import "@cloudflare/kumo/styles/standalone";
import { Button, LinkButton } from "@cloudflare/kumo";
import { ArrowSquareOutIcon, PlusIcon } from "@phosphor-icons/react";
function ButtonBasicDemo() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="secondary">Button</Button>
      <Button variant="secondary" shape="square" icon={PlusIcon} aria-label="Add" />
    </div>
  );
}
document.documentElement.dataset.mode = document.documentElement.classList.contains("dark") ? "dark" : "light";
export default ButtonBasicDemo;
