import "@cloudflare/kumo/styles/standalone";
import { useState } from "react";
import { Badge, Radio } from "@cloudflare/kumo";
function RadioBasicDemo() {
  const [value, setValue] = useState("email");
  return (
    <Radio.Group legend="Notification preference" value={value} onValueChange={setValue}>
      <Radio.Item label="Email" value="email" />
      <Radio.Item label="SMS" value="sms" />
      <Radio.Item label="Push notification" value="push" />
    </Radio.Group>
  );
}
document.documentElement.dataset.mode = document.documentElement.classList.contains("dark") ? "dark" : "light";
export default RadioBasicDemo;
