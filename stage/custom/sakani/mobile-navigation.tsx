import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { MobileNavigationMenu } from "@sakaniui/react";

export default function MobileNavigationDemo() {
  return (
    <div style={{ width: 390 }}>
      <MobileNavigationMenu
        label="Sakani"
        links={[
          { label: "Features", href: "#" },
          { label: "Pricing", href: "#" },
          { label: "Docs", href: "#" },
        ]}
        ctaLabel="Get started"
      />
    </div>
  );
}
