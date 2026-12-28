import "@cloudflare/kumo/styles/standalone";
import { forwardRef, useState } from "react";
import { Flow } from "@cloudflare/kumo";
import { ShikiProvider, CodeHighlighted } from "@cloudflare/kumo/code";
import { CaretDownIcon } from "@phosphor-icons/react";
var ExpandableNode = forwardRef(function ExpandableNode2({ title, children, ...props }, ref) {
  const [open, setOpen] = useState(false);
  return (
    <li ref={ref} {...props} className="overflow-hidden rounded-lg bg-kumo-base shadow ring ring-kumo-hairline">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2 text-sm font-medium text-kumo-default"
      >
        {title}
        <CaretDownIcon className={`size-4 text-kumo-subtle transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <div className="border-t border-kumo-hairline px-3 py-2 text-sm text-kumo-subtle">{children}</div>}
    </li>
  );
});
function FlowParallelDemo() {
  return (
    <Flow>
      <Flow.Node>Start</Flow.Node>
      <Flow.Parallel>
        <Flow.List>
          <Flow.Node>Branch A1</Flow.Node>
          <Flow.Node>Branch A2</Flow.Node>
        </Flow.List>
        <Flow.Node>Branch B</Flow.Node>
        <Flow.Node>Branch C</Flow.Node>
      </Flow.Parallel>
      <Flow.Node>End</Flow.Node>
    </Flow>
  );
}
document.documentElement.dataset.mode = document.documentElement.classList.contains("dark") ? "dark" : "light";
export default FlowParallelDemo;
