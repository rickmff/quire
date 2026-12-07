import { useState } from "react";
import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { Pagination } from "@sakaniui/react";

export default function PaginationDemo() {
  const [page, setPage] = useState(3);
  return <Pagination total={10} page={page} onPageChange={setPage} />;
}
