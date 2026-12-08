import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { Breadcrumb } from "@sakaniui/react";

export default function BreadcrumbDemo() {
  return <Breadcrumb items={[{ label: "Database", href: "#" }, { label: "CRM", href: "#" }, { label: "Leads" }]} />;
}
