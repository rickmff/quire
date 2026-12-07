import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { FileUpload } from "@sakaniui/react";

export default function FileUploadDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start", width: 420 }}>
      <FileUpload hint="PNG or JPG, up to 5MB" />
    </div>
  );
}
