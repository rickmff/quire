import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { Badge, Table } from "@sakaniui/react";

type Row = { id: string; name: string; plan: string; status: string };

const rows: Row[] = [
  { id: "1", name: "Amara Chen", plan: "Pro", status: "Active" },
  { id: "2", name: "Daniel Osei", plan: "Starter", status: "Trial" },
  { id: "3", name: "Priya Raman", plan: "Enterprise", status: "Active" },
];

const columns = [
  { key: "name" as const, header: "Customer" },
  { key: "plan" as const, header: "Plan" },
  {
    key: "status" as const,
    header: "Status",
    render: (row: Row) => (
      <Badge variant={row.status === "Active" ? "success" : "warning"} emphasis="subtle">
        {row.status}
      </Badge>
    ),
  },
];

export default function TableDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start", width: 560 }}>
      <Table columns={columns} rows={rows} />
    </div>
  );
}
