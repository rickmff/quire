import "@cloudflare/kumo/styles/standalone";
import { useState } from "react";
import { Pagination } from "@cloudflare/kumo";
function PaginationBasicDemo() {
  const [page, setPage] = useState(1);
  return <Pagination page={page} setPage={setPage} perPage={10} totalCount={100} />;
}
document.documentElement.dataset.mode = document.documentElement.classList.contains("dark") ? "dark" : "light";
export default PaginationBasicDemo;
