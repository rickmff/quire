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
function BasicLineChartDemo() {
  const isDarkMode = useIsDarkMode();
  const data = useMemo(
    () => [
      {
        name: "Requests",
        data: buildSeriesData(0, 50, 6e4, 1),
        color: ChartPalette.semantic("Neutral", isDarkMode),
      },
      {
        name: "Errors",
        data: buildSeriesData(1, 50, 6e4, 0.3),
        color: ChartPalette.semantic("Attention", isDarkMode),
      },
    ],
    [isDarkMode],
  );
  return (
    <TimeseriesChart echarts={echarts} isDarkMode={isDarkMode} data={data} xAxisName="Time (UTC)" yAxisName="Count" />
  );
}
function buildSeriesData(seed = 0, points = 50, stepMs = 6e4, timeScale = 1) {
  const end = Date.now();
  const start = end - (points - 1) * stepMs;
  return Array.from({ length: points }, (_, i) => {
    const ts = start + i * stepMs;
    const trend = i * 0.15;
    const noise = (Math.random() - 0.5) * 8;
    const value = Math.round((30 + seed * 15 + trend + noise) * 100) / 100;
    return [ts, value * timeScale];
  });
}
document.documentElement.dataset.mode = document.documentElement.classList.contains("dark") ? "dark" : "light";
export default BasicLineChartDemo;
