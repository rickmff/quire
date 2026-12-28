import "@cloudflare/kumo/styles/standalone";
import { InlineCopyText } from "@cloudflare/kumo";
function InlineCopyTextBasicDemo() {
  return (
    <InlineCopyText labels={{ copyAction: "Copy database ID", copied: "Database ID copied" }}>
      f86b3f10-32e9-4db7-ae95-84a1b2c3d4e5
    </InlineCopyText>
  );
}
document.documentElement.dataset.mode = document.documentElement.classList.contains("dark") ? "dark" : "light";
export default InlineCopyTextBasicDemo;
