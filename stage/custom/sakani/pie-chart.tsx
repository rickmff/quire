import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { PieChart } from "@sakaniui/react";

const data = [
  { label: "Direct", value: 42 },
  { label: "Organic", value: 31 },
  { label: "Referral", value: 18 },
  { label: "Paid", value: 9 },
];

export default function PieChartDemo() {
  return (
    <div style={{ width: 420 }}>
      <PieChart data={data} appearance="rich" />
    </div>
  );
}
