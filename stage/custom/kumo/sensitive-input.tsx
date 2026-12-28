import "@cloudflare/kumo/styles/standalone";
import { useState } from "react";
import { SensitiveInput, Button } from "@cloudflare/kumo";
function SensitiveInputDemo() {
  return (
    <div className="w-80">
      <SensitiveInput label="API Key" defaultValue="sk_live_abc123xyz789" />
    </div>
  );
}
document.documentElement.dataset.mode = document.documentElement.classList.contains("dark") ? "dark" : "light";
export default SensitiveInputDemo;
