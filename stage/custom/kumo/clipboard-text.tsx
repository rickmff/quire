import "@cloudflare/kumo/styles/standalone";
import { ClipboardText } from "@cloudflare/kumo";
function ClipboardTextBasicDemo() {
  return <ClipboardText text="0c239dd2" />;
}
document.documentElement.dataset.mode = document.documentElement.classList.contains("dark") ? "dark" : "light";
export default ClipboardTextBasicDemo;
