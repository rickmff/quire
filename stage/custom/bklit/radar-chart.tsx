import { RadarArea, RadarAxis, RadarChart, RadarGrid, RadarLabels } from "@/components/charts";

const metrics = [
  { key: "speed", label: "Speed" },
  { key: "reliability", label: "Reliability" },
  { key: "comfort", label: "Comfort" },
  { key: "safety", label: "Safety" },
  { key: "efficiency", label: "Efficiency" },
];

const data = [
  {
    label: "Model A",
    color: "var(--chart-line-primary)",
    values: { speed: 85, reliability: 70, comfort: 60, safety: 90, efficiency: 75 },
  },
  {
    label: "Model B",
    color: "var(--chart-line-secondary)",
    values: { speed: 60, reliability: 90, comfort: 85, safety: 70, efficiency: 65 },
  },
];

export default function RadarChartDemo() {
  return (
    <main className="flex min-h-svh w-full items-center justify-center p-6">
      <RadarChart data={data} metrics={metrics} size={320}>
        <RadarGrid />
        <RadarAxis />
        <RadarLabels fontSize={10} offset={16} />
        {data.map((item, index) => (
          <RadarArea key={item.label} index={index} />
        ))}
      </RadarChart>
    </main>
  );
}
