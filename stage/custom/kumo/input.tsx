import "@cloudflare/kumo/styles/standalone";
import { useState } from "react";
import { Input } from "@cloudflare/kumo";
function InputBasicDemo() {
  return <Input label="Email" placeholder="you@example.com" description="We'll never share your email" />;
}
document.documentElement.dataset.mode = document.documentElement.classList.contains("dark") ? "dark" : "light";
export default InputBasicDemo;
