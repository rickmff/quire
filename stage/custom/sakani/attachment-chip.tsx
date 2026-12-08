import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { AttachmentChip } from "@sakaniui/react";

export default function AttachmentChipDemo() {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
      <AttachmentChip type="file" name="Q4 pipeline.pdf" meta="PDF · 2.4 MB" onRemove={() => {}} />
      <AttachmentChip type="uploading" name="renewals.csv" progress={64} />
      <AttachmentChip type="error" name="contacts.xlsx" />
    </div>
  );
}
