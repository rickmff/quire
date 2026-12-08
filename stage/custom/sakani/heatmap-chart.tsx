import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { HeatmapChart } from "@sakaniui/react";

const data = [
  [12, 18, 24, 31, 28, 9, 4],
  [14, 22, 30, 38, 33, 11, 6],
  [9, 16, 21, 26, 24, 7, 3],
  [18, 27, 35, 44, 39, 14, 8],
];

export default function HeatmapChartDemo() {
  return (
    <div style={{ width: 560 }}>
      <HeatmapChart
        data={data}
        rowLabels={["Week 1", "Week 2", "Week 3", "Week 4"]}
        colLabels={["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]}
        valueLabel="sessions"
        appearance="rich"
      />
    </div>
  );
}
