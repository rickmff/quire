import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { ProductGallery } from "@sakaniui/react";

const shot = (a: string, b: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="400" height="400" fill="url(#g)"/><circle cx="200" cy="215" r="92" fill="#fff" fill-opacity=".28"/></svg>`)}`;

const images = [
  { src: shot("#e0d8d1", "#a88b73"), alt: "Front view" },
  { src: shot("#c9d6c3", "#5f7a5a"), alt: "Side view" },
  { src: shot("#cdd3f5", "#7e7aff"), alt: "Detail" },
];

export default function ProductGalleryDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start", width: 420 }}>
      <ProductGallery images={images} />
    </div>
  );
}
