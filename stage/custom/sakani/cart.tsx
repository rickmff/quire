import { useState } from "react";
import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { CartItem } from "@sakaniui/react";

const shot = (a: string, b: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="400" height="400" fill="url(#g)"/><circle cx="200" cy="215" r="92" fill="#fff" fill-opacity=".28"/></svg>`)}`;

export default function CartDemo() {
  const [qty, setQty] = useState(1);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start", width: 480 }}>
      <CartItem
        image={shot("#e0d8d1", "#a88b73")}
        name="Ceramic Pour-Over Mug"
        variant="Color: Sand"
        price={38}
        quantity={qty}
        onQuantityChange={setQty}
        onRemove={() => {}}
      />
    </div>
  );
}
