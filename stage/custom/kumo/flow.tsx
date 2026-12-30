import "@cloudflare/kumo/styles/standalone";

import { Flow } from "@cloudflare/kumo";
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
