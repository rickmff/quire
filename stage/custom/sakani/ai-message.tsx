import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { AiMessage } from "@sakaniui/react";

export default function AiMessageDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start", width: 640 }}>
      <AiMessage role="user">Which deals need a follow-up this week?</AiMessage>
      <AiMessage onCopy={() => {}} onRegenerate={() => {}} onFeedback={() => {}}>
        Your pipeline looks healthy. Three deals moved forward this week, and two of them are worth a closer look before
        Friday.
      </AiMessage>
    </div>
  );
}
