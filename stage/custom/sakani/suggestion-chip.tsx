import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { SuggestionChip } from "@sakaniui/react";
import { IconChartBar, IconMail } from "@sakaniui/react/icons";

export default function SuggestionChipDemo() {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
      <SuggestionChip
        variant="starter"
        index={0}
        icon={IconChartBar}
        label="Summarise my pipeline"
        hint="Deals by stage, and what is at risk"
      />
      <SuggestionChip
        variant="starter"
        index={1}
        icon={IconMail}
        label="Draft a renewal email"
        hint="For the Acme account"
      />
    </div>
  );
}
