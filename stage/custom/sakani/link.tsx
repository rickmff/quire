import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { Link } from "@sakaniui/react";

export default function LinkDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start" }}>
      <Link href="#">See pricing</Link>
      <Link href="https://github.com/samzydd/Sakaniui" external>
        View on GitHub
      </Link>
    </div>
  );
}
