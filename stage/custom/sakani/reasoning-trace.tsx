import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { ReasoningTrace } from "@sakaniui/react";

export default function ReasoningTraceDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start", width: 560 }}>
      <ReasoningTrace status="done" elapsed={6} summary="Found two deals to chase before Friday" defaultOpen>
        {[
          "Looking at deals that moved stage this week.",
          "Acme and Northwind both have a proposal out with no reply in five days.",
          "Those two are worth a follow-up before Friday.",
        ]}
      </ReasoningTrace>
    </div>
  );
}
