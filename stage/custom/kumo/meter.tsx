import "@cloudflare/kumo/styles/standalone";
import { Meter } from "@cloudflare/kumo";
function MeterBasicDemo() {
  return <Meter label="Storage used" value={65} />;
}
document.documentElement.dataset.mode = document.documentElement.classList.contains("dark") ? "dark" : "light";
export default MeterBasicDemo;
