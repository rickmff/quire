import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { ToolCall } from "@sakaniui/react";

export default function ToolCallDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start", width: 520 }}>
      <ToolCall
        status="done"
        name="search_crm"
        args={'(query="Acme Corp")'}
        duration="1.2s"
        input={{ query: "Acme Corp", limit: 5 }}
        output={{ results: 3, top: "Acme Corp" }}
      />
      <ToolCall status="running" name="draft_email" args={'(to="Acme")'} />
    </div>
  );
}
