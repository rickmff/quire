import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { FeaturedIcon, Metric } from "@sakaniui/react";
import { IconBolt } from "@sakaniui/react/icons";

export default function MarketingElementsDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start" }}>
      <div style={{ display: "flex", gap: 12 }}>
        <FeaturedIcon icon={<IconBolt size={20} />} variant="light" />
        <FeaturedIcon icon={<IconBolt size={20} />} variant="outline" />
        <FeaturedIcon icon={<IconBolt size={20} />} variant="solid" />
        <FeaturedIcon icon={<IconBolt size={20} />} variant="subtle" />
      </div>
      <div style={{ display: "flex", gap: 32 }}>
        <Metric value="1500+" label="Components and variants" />
        <Metric value="42" label="Blocks" />
      </div>
    </div>
  );
}
