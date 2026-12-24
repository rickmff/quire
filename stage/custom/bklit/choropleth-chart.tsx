import {
  ChoroplethChart,
  ChoroplethFeatureComponent,
  ChoroplethGraticule,
  ChoroplethTooltip,
} from "@/components/charts";
import { useWorldDataStandalone } from "@/lib/use-world-data";

export default function ChoroplethChartDemo() {
  const { worldData } = useWorldDataStandalone();
  return (
    <main className="flex min-h-svh w-full items-center justify-center p-6">
      <div className="w-full max-w-3xl">
        {worldData ? (
          <ChoroplethChart data={worldData} aspectRatio="2 / 1">
            <ChoroplethGraticule />
            <ChoroplethFeatureComponent fill="var(--chart-scale-03)" />
            <ChoroplethTooltip />
          </ChoroplethChart>
        ) : null}
      </div>
    </main>
  );
}
