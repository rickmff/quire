import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { Tabs } from "@sakaniui/react";

const items = [
  { value: "overview", label: "Overview" },
  { value: "activity", label: "Activity" },
  { value: "settings", label: "Settings" },
];

export default function TabsDemo() {
  return <Tabs items={items} defaultValue="overview" />;
}
