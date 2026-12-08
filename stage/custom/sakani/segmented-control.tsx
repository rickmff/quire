import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { SegmentedControl } from "@sakaniui/react";

export default function SegmentedControlDemo() {
  return (
    <SegmentedControl
      defaultValue="week"
      options={[
        { value: "day", label: "Day" },
        { value: "week", label: "Week" },
        { value: "month", label: "Month" },
      ]}
    />
  );
}
