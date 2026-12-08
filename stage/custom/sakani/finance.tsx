import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { Balance } from "@sakaniui/react";

export default function FinanceDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start", width: 380 }}>
      <Balance
        label="Total balance"
        value="$24,980.50"
        change={{ value: "+$1,240.50", direction: "up", label: "this month" }}
        progress={68}
      />
    </div>
  );
}
