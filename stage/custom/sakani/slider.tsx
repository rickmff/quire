import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { Slider } from "@sakaniui/react";

export default function SliderDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start", width: 300 }}>
      <Slider label="Volume" defaultValue={60} />
    </div>
  );
}
