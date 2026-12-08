import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { AreaChart } from "@sakaniui/react";

const data = [
  { label: "Jan", value: 4200 },
  { label: "Feb", value: 5100 },
  { label: "Mar", value: 4700 },
  { label: "Apr", value: 6200 },
  { label: "May", value: 5900 },
  { label: "Jun", value: 7400 },
];

export default function AreaChartDemo() {
  return (
    <div style={{ width: 560 }}>
      <AreaChart data={data} height={240} appearance="rich" />
    </div>
  );
}
