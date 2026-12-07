import { useState } from "react";
import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { ChainOfThought, ChainOfThoughtStep } from "@sakaniui/react";

export default function ChainOfThoughtDemo() {
  const [startedAt] = useState(() => Date.now());
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start", width: 520 }}>
      <ChainOfThought title="Researching" status="working" startedAt={startedAt}>
        <ChainOfThoughtStep status="done" label="Searched the web" query="best CRM for startups" count={12} />
        <ChainOfThoughtStep status="done" label="Read pricing pages" count={4} />
        <ChainOfThoughtStep status="active" label="Comparing plans" />
      </ChainOfThought>
    </div>
  );
}
