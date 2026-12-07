import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { HeroBlock } from "@sakaniui/react/blocks";

const shot = (a: string, b: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="400" height="400" fill="url(#g)"/><circle cx="200" cy="215" r="92" fill="#fff" fill-opacity=".28"/></svg>`)}`;

export default function MarketingSectionsDemo() {
  return (
    <HeroBlock
      eyebrow="Now open source"
      title="Design faster. Ship sooner."
      description="An open-source, production-ready design system with full Figma-to-React parity."
      primaryAction={{ label: "Get started" }}
      secondaryAction={{ label: "View on GitHub" }}
      image={shot("#cdd3f5", "#7e7aff")}
      caption="Free and open source · MIT licensed"
      layout="centered"
    />
  );
}
