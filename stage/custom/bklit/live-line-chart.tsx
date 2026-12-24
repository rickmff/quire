import { useEffect, useState } from "react";
import { ChartTooltip, LiveLine, LiveLineChart, LiveXAxis } from "@/components/charts";

type Point = { time: number; value: number };

const next = (prev: number, step: number) => prev + Math.sin(step / 2.3) * 3 + Math.cos(step / 1.7) * 2;

function seed(): Point[] {
  const now = Date.now() / 1000;
  let value = 100;
  return Array.from({ length: 30 }, (_, i) => {
    value = next(value, i);
    return { time: now - (29 - i), value };
  });
}

export default function LiveLineChartDemo() {
  const [data, setData] = useState<Point[]>(seed);
  useEffect(() => {
    let step = 30;
    const id = setInterval(() => {
      step += 1;
      setData((prev) => [...prev.slice(-120), { time: Date.now() / 1000, value: next(prev.at(-1)!.value, step) }]);
    }, 1000);
    return () => clearInterval(id);
  }, []);
  const value = data.at(-1)!.value;
  return (
    <main className="flex min-h-svh w-full items-center justify-center p-6">
      <div className="h-72 w-full max-w-3xl">
        <LiveLineChart data={data} value={value} window={30}>
          <LiveLine dataKey="value" stroke="var(--chart-line-primary)" formatValue={(v) => `$${v.toFixed(2)}`} />
          <ChartTooltip showDatePill={false} />
          <LiveXAxis />
        </LiveLineChart>
      </div>
    </main>
  );
}
