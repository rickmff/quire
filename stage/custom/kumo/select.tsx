import "@cloudflare/kumo/styles/standalone";
import { useState } from "react";
import { Select } from "@cloudflare/kumo";
function SelectBasicDemo() {
  const [value, setValue] = useState("apple");
  return (
    <Select
      label="Favorite Fruit"
      className="w-[200px]"
      value={value}
      onValueChange={(v) => setValue(v ?? "apple")}
      items={{ apple: "Apple", banana: "Banana", cherry: "Cherry" }}
    />
  );
}
document.documentElement.dataset.mode = document.documentElement.classList.contains("dark") ? "dark" : "light";
export default SelectBasicDemo;
