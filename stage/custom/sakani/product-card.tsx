import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { ProductCard } from "@sakaniui/react";

const shot = (a: string, b: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="400" height="400" fill="url(#g)"/><circle cx="200" cy="215" r="92" fill="#fff" fill-opacity=".28"/></svg>`)}`;

export default function ProductCardDemo() {
  return (
    <div style={{ width: 280 }}>
      <ProductCard
        image={shot("#e0d8d1", "#a88b73")}
        name="Ceramic Pour-Over Mug"
        description="Handcrafted from natural stoneware clay, this minimal pour-over mug…"
        price={28}
        rating={5}
        colors={[
          { id: "navy", color: "#1b284d", label: "Navy" },
          { id: "sand", color: "#e0d8d1", label: "Sand", selected: true },
          { id: "periwinkle", color: "#7e7aff", label: "Periwinkle" },
        ]}
      />
    </div>
  );
}
