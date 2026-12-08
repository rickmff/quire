import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { RadarChart } from "@sakaniui/react";

const data = [
  { label: "January", value: 240 },
  { label: "February", value: 300 },
  { label: "March", value: 256 },
  { label: "April", value: 280 },
  { label: "May", value: 210 },
  { label: "June", value: 320 },
];

export default function RadarChartDemo() {
  return (
    <div style={{ width: 420 }}>
      <RadarChart data={data} appearance="rich" />
    </div>
  );
}
