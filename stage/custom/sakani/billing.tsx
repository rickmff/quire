import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { CurrentPlanBlock } from "@sakaniui/react/blocks";

export default function BillingDemo() {
  return (
    <div style={{ width: 560 }}>
      <CurrentPlanBlock
        planName="Pro plan"
        price="$29"
        status="active"
        usageLabel="Seats used"
        usageValue="8 / 10"
        usagePercent={80}
      />
    </div>
  );
}
