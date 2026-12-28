import "@cloudflare/kumo/styles/standalone";
import { Banner, Text, Link } from "@cloudflare/kumo";
import { Info, WarningCircle, Warning, X } from "@phosphor-icons/react";
function BannerVariantsDemo() {
  return (
    <div className="w-full space-y-3">
      <Banner icon={<Info weight="fill" />} title="Update available" description="A new version is ready to install." />
      <Banner
        icon={<Warning weight="fill" />}
        variant="alert"
        title="Session expiring"
        description="Your session will expire in 5 minutes."
      />
      <Banner
        icon={<WarningCircle weight="fill" />}
        variant="error"
        title="Save failed"
        description="We couldn't save your changes. Please try again."
      />
      <Banner
        icon={<Info weight="fill" />}
        variant="secondary"
        title="Maintenance scheduled"
        description="This service will be unavailable for 10 minutes."
      />
    </div>
  );
}
document.documentElement.dataset.mode = document.documentElement.classList.contains("dark") ? "dark" : "light";
export default BannerVariantsDemo;
