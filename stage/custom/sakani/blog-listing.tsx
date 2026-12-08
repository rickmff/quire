import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { BlogListingCard } from "@sakaniui/react";

const shot = (a: string, b: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="400" height="400" fill="url(#g)"/><circle cx="200" cy="215" r="92" fill="#fff" fill-opacity=".28"/></svg>`)}`;

export default function BlogListingDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start", width: 380 }}>
      <BlogListingCard
        image={shot("#7e7aff", "#d200af")}
        category="Engineering"
        readTime="11 mins read"
        title="Why your design system drifts"
        excerpt="Two artefacts maintained by hand will always diverge. Generating one from the other is the only fix that holds."
        author={{ name: "Amara Chen", date: "Aug 12, 2026" }}
      />
    </div>
  );
}
