import "@cloudflare/kumo/styles/standalone";
import { useState } from "react";
import { Slider } from "@cloudflare/kumo";
function SliderRangeDemo() {
  return (
    <Slider
      label="Price range"
      defaultValue={[25, 75]}
      getAriaLabel={(index) => (index === 0 ? "Minimum price" : "Maximum price")}
      className="w-72"
    />
  );
}
document.documentElement.dataset.mode = document.documentElement.classList.contains("dark") ? "dark" : "light";
export default SliderRangeDemo;
