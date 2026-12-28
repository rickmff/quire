import "@cloudflare/kumo/styles/standalone";
import { useState } from "react";
import { TableOfContents, useTableOfContentsActiveId } from "@cloudflare/kumo";
var headings = [
  { text: "Introduction" },
  { text: "Installation" },
  { text: "Usage" },
  { text: "API Reference" },
  { text: "Examples" },
];
function DemoWrapper({ children }) {
  return <div className="min-w-48">{children}</div>;
}
function TableOfContentsBasicDemo() {
  return (
    <DemoWrapper>
      <TableOfContents>
        <TableOfContents.Title>On this page</TableOfContents.Title>
        <TableOfContents.List>
          {headings.map((heading) => (
            <TableOfContents.Item key={heading.text} active={heading.text === "Usage"} className="cursor-pointer">
              {heading.text}
            </TableOfContents.Item>
          ))}
        </TableOfContents.List>
      </TableOfContents>
    </DemoWrapper>
  );
}
document.documentElement.dataset.mode = document.documentElement.classList.contains("dark") ? "dark" : "light";
export default TableOfContentsBasicDemo;
