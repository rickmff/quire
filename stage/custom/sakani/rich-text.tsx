import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { List, RichTextHeading, RichTextParagraph } from "@sakaniui/react";

export default function RichTextDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start", width: 560 }}>
      <RichTextHeading level="h2">Why a single source of truth</RichTextHeading>
      <RichTextParagraph>
        Most design systems drift because the Figma file and the code are maintained separately. Sakani exports one from
        the other.
      </RichTextParagraph>
      <List
        style="check"
        items={["Tokens match exactly", "States are real, not redrawn", "Dark mode ships from day one"]}
      />
    </div>
  );
}
