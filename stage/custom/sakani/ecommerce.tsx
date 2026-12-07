import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { Table } from "@sakaniui/react";
import { ProductGridBlock } from "@sakaniui/react/blocks";

const shot = (a: string, b: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="400" height="400" fill="url(#g)"/><circle cx="200" cy="215" r="92" fill="#fff" fill-opacity=".28"/></svg>`)}`;

export default function EcommerceDemo() {
  return (
    <ProductGridBlock
      title="Best sellers"
      products={[
        { image: shot("#e0d8d1", "#a88b73"), name: "Ceramic Pour-Over Mug", price: 28 },
        { image: shot("#c9d6c3", "#5f7a5a"), name: "Linen Table Runner", price: 34 },
        { image: shot("#cdd3f5", "#7e7aff"), name: "Oak Serving Board", price: 56 },
      ]}
    />
  );
}
