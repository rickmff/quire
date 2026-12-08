import { useState } from "react";
import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { ColorSwatch, PriceDisplay, QuantitySelector, StockStatus } from "@sakaniui/react";

const colors = [
  { label: "Navy", color: "#1b284d" },
  { label: "Sand", color: "#e0d8d1" },
  { label: "Periwinkle", color: "#7e7aff" },
];

export default function ProductOptionsDemo() {
  const [color, setColor] = useState("Sand");
  const [qty, setQty] = useState(1);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start" }}>
      <PriceDisplay price={28} compareAtPrice={36} />
      <div style={{ display: "flex", gap: 8 }}>
        {colors.map((c) => (
          <ColorSwatch
            key={c.label}
            color={c.color}
            label={c.label}
            selected={color === c.label}
            onSelect={() => setColor(c.label)}
          />
        ))}
      </div>
      <QuantitySelector quantity={qty} onQuantityChange={setQty} />
      <StockStatus quantity={4} />
    </div>
  );
}
