import "@cloudflare/kumo/styles/standalone";
import { useState, useEffect } from "react";
import { Select, Text, Badge } from "@cloudflare/kumo";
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
var longListItems = Array.from({ length: 50 }, (_, i) => ({
  value: `item-${i + 1}`,
  label: `Option ${i + 1}`,
}));
document.documentElement.dataset.mode = document.documentElement.classList.contains("dark") ? "dark" : "light";
export default SelectBasicDemo;
