import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { Skeleton } from "@sakaniui/react";

export default function SkeletonDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start" }}>
      <Skeleton variant="circle" width={40} height={40} />
      <Skeleton variant="text" width={220} />
      <Skeleton variant="text" width={160} />
    </div>
  );
}
