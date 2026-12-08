import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { BarChart } from "@sakaniui/react";

const data = [
  { label: "Jan", value: 4200 },
  { label: "Feb", value: 5100 },
  { label: "Mar", value: 4700 },
  { label: "Apr", value: 6200 },
  { label: "May", value: 5900 },
  { label: "Jun", value: 7400 },
];

export default function BarChartDemo() {
  return (
    <div style={{ width: 560 }}>
      <BarChart data={data} appearance="rich" />
    </div>
  );
}
