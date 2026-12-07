import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { Toast } from "@sakaniui/react";

export default function ToastDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start", width: 380 }}>
      <Toast status="success" title="Changes saved" />
      <Toast status="error" title="Upload failed" description="The file is larger than 5MB." />
    </div>
  );
}
