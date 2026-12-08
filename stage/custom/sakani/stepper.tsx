import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { Stepper } from "@sakaniui/react";

const steps = [
  { label: "Account", description: "Your details" },
  { label: "Workspace", description: "Name and members" },
  { label: "Billing", description: "Plan and payment" },
];

export default function StepperDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start", width: 560 }}>
      <Stepper steps={steps} current={1} />
    </div>
  );
}
