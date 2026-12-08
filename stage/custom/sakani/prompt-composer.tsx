import { useState } from "react";
import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { PromptComposer } from "@sakaniui/react";

export default function PromptComposerDemo() {
  const [status, setStatus] = useState<"idle" | "streaming">("idle");
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start", width: 560 }}>
      <PromptComposer
        status={status}
        onSubmit={() => setStatus("streaming")}
        onStop={() => setStatus("idle")}
        onAttach={() => {}}
        placeholder="Ask anything, or type / for skills"
        aria-label="Message"
      />
    </div>
  );
}
