import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { Flag } from "@sakaniui/react";

export default function FlagDemo() {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
      <Flag country="JP" size={32} />
      <Flag country="GB" size={32} />
      <Flag country="AU" size={32} />
      <Flag country="IN" size={32} />
      <Flag country="SG" size={32} />
    </div>
  );
}
