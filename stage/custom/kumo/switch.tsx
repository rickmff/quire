import "@cloudflare/kumo/styles/standalone";
import { useState } from "react";
import { Switch } from "@cloudflare/kumo";
function SwitchBasicDemo() {
  const [checked, setChecked] = useState(false);
  return <Switch label="Switch" checked={checked} onCheckedChange={setChecked} />;
}
document.documentElement.dataset.mode = document.documentElement.classList.contains("dark") ? "dark" : "light";
export default SwitchBasicDemo;
