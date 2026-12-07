import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { CodeSnippet } from "@sakaniui/react";

export default function CodeSnippetDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start", width: 420 }}>
      <CodeSnippet filename="install.sh" code="npm install @sakaniui/react" />
    </div>
  );
}
