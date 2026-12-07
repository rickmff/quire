import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { SectionHeading } from "@sakaniui/react";

export default function SectionHeadingDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start", width: 640 }}>
      <SectionHeading
        eyebrow="Features"
        title="Everything a real product needs"
        subtitle="Not a component playground: a system built to ship actual screens."
      />
    </div>
  );
}
