import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { RadialChart } from "@sakaniui/react";

const data = [{ label: "Users", value: 800, max: 1000 }];

export default function RadialChartDemo() {
  return (
    <div style={{ width: 360 }}>
      <RadialChart data={data} variant="text" centerValue="800" centerCaption="Users" appearance="rich" />
    </div>
  );
}
