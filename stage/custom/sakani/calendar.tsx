import { useState } from "react";
import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { Calendar } from "@sakaniui/react";

export default function CalendarDemo() {
  const [date, setDate] = useState<Date | undefined>(new Date());
  return <Calendar value={date} onChange={setDate} />;
}
