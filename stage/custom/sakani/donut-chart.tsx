import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { DonutChart } from "@sakaniui/react";

const data = [
  { label: "Website", value: 48 },
  { label: "Mobile app", value: 27 },
  { label: "Marketplace", value: 18 },
  { label: "Retail", value: 7 },
];

export default function DonutChartDemo() {
  return (
    <div style={{ width: 420 }}>
      <DonutChart data={data} appearance="rich" />
    </div>
  );
}
