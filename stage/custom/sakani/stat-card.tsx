import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { StatCard } from "@sakaniui/react";

export default function StatCardDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start", width: 320 }}>
      <StatCard
        title="Monthly revenue"
        value="$48,900"
        delta="+12.5%"
        trend="up"
        description="vs. last month"
        sparkline={[4, 6, 5, 8, 7, 10, 9, 12]}
      />
    </div>
  );
}
