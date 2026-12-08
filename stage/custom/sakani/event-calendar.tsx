import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { MonthCalendar } from "@sakaniui/react";

const day = (d: number, h = 9) => {
  const t = new Date();
  return new Date(t.getFullYear(), t.getMonth(), d, h);
};

const events = [
  { id: "1", title: "Design review", start: day(4, 10), end: day(4, 11), color: "blue" as const },
  { id: "2", title: "Offsite", start: day(11), end: day(13), allDay: true, color: "green" as const },
  { id: "3", title: "Launch", start: day(18, 14), end: day(18, 15), color: "orange" as const },
  { id: "4", title: "1:1 with Amara", start: day(22, 9), end: day(22, 10), color: "purple" as const },
];

export default function EventCalendarDemo() {
  return (
    <div style={{ width: 900 }}>
      <MonthCalendar events={events} />
    </div>
  );
}
