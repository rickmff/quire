import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { PricingTableBlock } from "@sakaniui/react/blocks";

export default function PricingTableDemo() {
  return (
    <PricingTableBlock
      eyebrow="Pricing"
      title="Simple, transparent pricing"
      subtitle="Choose the plan that fits how your team builds."
      plans={[
        {
          name: "Starter",
          price: "$0",
          period: "/month",
          description: "For solo builders exploring the system.",
          ctaLabel: "Get started",
          features: ["Up to 3 projects", "Core components", "Community support", "MIT license"],
        },
        {
          name: "Pro",
          price: "$29",
          period: "/month",
          description: "For teams shipping product.",
          ctaLabel: "Start free trial",
          highlighted: true,
          features: ["Unlimited projects", "All components & blocks", "Priority support", "Figma team library"],
        },
        {
          name: "Enterprise",
          price: "Custom",
          description: "For organizations with advanced needs.",
          ctaLabel: "Contact sales",
          features: ["Everything in Pro", "Dedicated support", "Custom theming", "SLA & security review"],
        },
      ]}
    />
  );
}
