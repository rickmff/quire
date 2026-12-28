import "@cloudflare/kumo/styles/standalone";
import { Empty, Button } from "@cloudflare/kumo";
import { Database, FolderOpen, CloudSlash, PackageIcon, CodeIcon, GlobeIcon } from "@phosphor-icons/react";
function EmptyDemo() {
  return (
    <Empty
      icon={<PackageIcon size={48} />}
      title="No packages found"
      description="Get started by installing your first package."
      commandLine="npm install @cloudflare/kumo"
      contents={
        <div className="flex items-center gap-2">
          <Button icon={<CodeIcon />}>See examples</Button>
          <Button icon={<GlobeIcon />} variant="primary">
            View documentation
          </Button>
        </div>
      }
    />
  );
}
document.documentElement.dataset.mode = document.documentElement.classList.contains("dark") ? "dark" : "light";
export default EmptyDemo;
