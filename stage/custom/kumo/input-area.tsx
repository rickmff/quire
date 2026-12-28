import "@cloudflare/kumo/styles/standalone";
import { InputArea } from "@cloudflare/kumo";
function InputAreaBasicDemo() {
  return (
    <InputArea
      label="Description"
      placeholder="Enter a description..."
      description="Provide details about your project"
    />
  );
}
document.documentElement.dataset.mode = document.documentElement.classList.contains("dark") ? "dark" : "light";
export default InputAreaBasicDemo;
