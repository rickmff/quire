import "@cloudflare/kumo/styles/standalone";
import { ChartPalette, TimeseriesChart, Chart, ChartLegend, LayerCard, Select, Switch } from "@cloudflare/kumo";
import * as echarts from "echarts/core";
import { BarChart, LineChart, PieChart } from "echarts/charts";
import { useCallback, useEffect as useEffect2, useMemo, useRef, useState as useState2 } from "react";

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

import {
  AriaComponent,
  AxisPointerComponent,
  BrushComponent,
  GridComponent,
  LegendComponent,
  MarkLineComponent,
  ToolboxComponent,
  TooltipComponent,
} from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import { LabelLayout, UniversalTransition } from "echarts/features";
echarts.use([
  BarChart,
  LineChart,
  PieChart,
  AxisPointerComponent,
  BrushComponent,
  GridComponent,
  LegendComponent,
  MarkLineComponent,
  ToolboxComponent,
  TooltipComponent,
  AriaComponent,
  LabelLayout,
  UniversalTransition,
  CanvasRenderer,
]);
function PieChartDemo() {
  const isDarkMode = useIsDarkMode();
  const options = useMemo(
    () => ({
      animation: true,
      animationDuration: 2e3,
      tooltip: {
        show: true,
      },
      series: [
        {
          type: "pie",
          data: [
            { value: 101, name: "Series A" },
            { value: 202, name: "Series B" },
            { value: 303, name: "Series C" },
            { value: 404, name: "Series D" },
            { value: 505, name: "Series E" },
          ],
        },
      ],
    }),
    [],
  );
  return <Chart echarts={echarts} options={options} height={400} isDarkMode={isDarkMode} />;
}
document.documentElement.dataset.mode = document.documentElement.classList.contains("dark") ? "dark" : "light";
export default PieChartDemo;
