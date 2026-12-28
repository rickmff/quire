import "@cloudflare/kumo/styles/standalone";
import { useState as useState2, useMemo } from "react";
import { SankeyChart, ChartPalette } from "@cloudflare/kumo";
import * as echarts from "echarts/core";
import { SankeyChart as SankeyChartType } from "echarts/charts";
import { TooltipComponent } from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";

import { useState, useEffect } from "react";
function getIsDark() {
  if (typeof document === "undefined") return false;
  const root = document.documentElement;
  const mode = root.getAttribute("data-mode");
  if (mode === "dark") return true;
  if (mode === "light") return false;
  if (root.classList.contains("dark")) return true;
  if (root.classList.contains("light")) return false;
  return window.matchMedia?.("(prefers-color-scheme: dark)")?.matches ?? false;
}
function useIsDarkMode() {
  const [isDark, setIsDark] = useState(getIsDark);
  useEffect(() => {
    const root = document.documentElement;
    const update = () => setIsDark(getIsDark());
    const mo = new MutationObserver(update);
    mo.observe(root, {
      attributes: true,
      attributeFilter: ["data-mode", "class"],
    });
    const mql = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (mql) {
      mql.addEventListener("change", update);
    }
    return () => {
      if (mql) {
        mql.removeEventListener("change", update);
      }
      mo.disconnect();
    };
  }, []);
  return isDark;
}

echarts.use([SankeyChartType, TooltipComponent, CanvasRenderer]);
var basicNodes = [
  { name: "Users", value: 103600, color: ChartPalette.categorical(0) },
  { name: "Networks", value: 84100, color: ChartPalette.categorical(1) },
  { name: "Devices", value: 50800, color: ChartPalette.categorical(2) },
  { name: "Other", value: 2e3, color: ChartPalette.categorical(3) },
  { name: "Apps", value: 122600, color: ChartPalette.categorical(4) },
  { name: "Tunnels", value: 87800, color: ChartPalette.categorical(5) },
  { name: "BYOIP", value: 29500, color: ChartPalette.categorical(6) },
  { name: "Other Target", value: 600, color: ChartPalette.categorical(7) },
];
var basicLinks = [
  { source: 0, target: 4, value: 8e4 },
  { source: 0, target: 5, value: 2e4 },
  { source: 0, target: 6, value: 3600 },
  { source: 1, target: 4, value: 3e4 },
  { source: 1, target: 5, value: 5e4 },
  { source: 1, target: 6, value: 4100 },
  { source: 2, target: 4, value: 1e4 },
  { source: 2, target: 5, value: 15e3 },
  { source: 2, target: 6, value: 2e4 },
  { source: 2, target: 7, value: 5800 },
  { source: 3, target: 5, value: 1400 },
  { source: 3, target: 7, value: 600 },
];
function SankeyChartBasicDemo() {
  const isDarkMode = useIsDarkMode();
  return <SankeyChart echarts={echarts} nodes={basicNodes} links={basicLinks} height={350} isDarkMode={isDarkMode} />;
}
var multiLevelNodes = [
  { name: "Input 1", color: ChartPalette.categorical(0) },
  { name: "Input 2", color: ChartPalette.categorical(1) },
  { name: "Process A", color: ChartPalette.categorical(2) },
  { name: "Process B", color: ChartPalette.categorical(3) },
  { name: "Output X", color: ChartPalette.categorical(4) },
  { name: "Output Y", color: ChartPalette.categorical(5) },
];
document.documentElement.dataset.mode = document.documentElement.classList.contains("dark") ? "dark" : "light";
export default SankeyChartBasicDemo;
