import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { RegionMap, RegionMapLegend } from "@sakaniui/react";
import { UK_REGIONS, UK_REGIONS_VIEWBOX } from "@sakaniui/react/regions/uk";

const scale = { breaks: [20, 40, 60, 80] };

export default function RegionMapDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start", width: 420 }}>
      <RegionMap
        regions={UK_REGIONS}
        viewBox={UK_REGIONS_VIEWBOX}
        values={{ SC: 82, WA: 41, LN: 95, NW: 58, NE: 33, SW: 64, SE: 77 }}
        scale={scale}
        formatValue={(n) => n + " accounts"}
      />
      <RegionMapLegend scale={scale} formatValue={(n) => String(n)} />
    </div>
  );
}
