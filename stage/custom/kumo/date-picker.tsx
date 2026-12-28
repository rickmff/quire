import "@cloudflare/kumo/styles/standalone";
import { useState } from "react";
import { DatePicker, Popover, Button } from "@cloudflare/kumo";
import { CalendarDotsIcon } from "@phosphor-icons/react";
function DatePickerSingleDemo() {
  const [date, setDate] = useState();
  return (
    <div className="flex flex-col gap-4">
      <DatePicker
        className="p-3"
        mode="single"
        selected={date}
        onChange={(d) => {
          if (d) {
            setDate(d);
          }
        }}
      />
      <p className="text-sm text-kumo-subtle">Selected: {date ? date.toLocaleDateString() : "None"}</p>
    </div>
  );
}
document.documentElement.dataset.mode = document.documentElement.classList.contains("dark") ? "dark" : "light";
export default DatePickerSingleDemo;
