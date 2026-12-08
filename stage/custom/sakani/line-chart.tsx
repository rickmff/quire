import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { LineChart } from "@sakaniui/react";

const data = [
  { label: "Jan", revenue: 4200, costs: 2400 },
  { label: "Feb", revenue: 3800, costs: 2600 },
  { label: "Mar", revenue: 5100, costs: 2900 },
  { label: "Apr", revenue: 5800, costs: 3100 },
  { label: "May", revenue: 6400, costs: 3300 },
  { label: "Jun", revenue: 7200, costs: 3500 },
];

export default function LineChartDemo() {
  return (
    <div style={{ width: 560 }}>
      <LineChart data={data} series={["revenue", "costs"]} appearance="rich" />
    </div>
  );
}
