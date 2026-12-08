import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { OnboardingProgressBlock } from "@sakaniui/react/blocks";

export default function PanelsDemo() {
  return (
    <div style={{ width: 420 }}>
      <OnboardingProgressBlock
        items={[
          { label: "Profile", progress: 100 },
          { label: "Team", progress: 60 },
          { label: "Integrations", progress: 0 },
        ]}
      />
    </div>
  );
}
