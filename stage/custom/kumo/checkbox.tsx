import "@cloudflare/kumo/styles/standalone";
import { useState } from "react";
import { Checkbox } from "@cloudflare/kumo";
function CheckboxBasicDemo() {
  const [checked, setChecked] = useState(false);
  return <Checkbox label="Accept terms and conditions" checked={checked} onCheckedChange={setChecked} />;
}
document.documentElement.dataset.mode = document.documentElement.classList.contains("dark") ? "dark" : "light";
export default CheckboxBasicDemo;
