import "@cloudflare/kumo/styles/standalone";
import { SkeletonLine } from "@cloudflare/kumo";
function SkeletonLineDemo() {
  return (
    <div className="flex w-64 flex-col gap-3">
      <SkeletonLine />
      <SkeletonLine />
      <SkeletonLine />
    </div>
  );
}
document.documentElement.dataset.mode = document.documentElement.classList.contains("dark") ? "dark" : "light";
export default SkeletonLineDemo;
