import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { FunnelChart } from "@sakaniui/react";

const data = [
  { label: "Visited pricing", value: 12400 },
  { label: "Started trial", value: 4800 },
  { label: "Invited a teammate", value: 2100 },
  { label: "Converted", value: 940 },
];

export default function FunnelChartDemo() {
  return (
    <div style={{ width: 560 }}>
      <FunnelChart data={data} appearance="rich" />
    </div>
  );
}
