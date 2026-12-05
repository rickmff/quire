import { typeById } from "@/lib/types";

const FAMILY_LABEL: Record<string, string> = {
  Input: "Inputs",
  Overlay: "Overlays",
  Section: "Sections",
  Effect: "Effects",
};
const TYPE_LABEL: Record<string, string> = {
  "text-effect": "Text effects",
  background: "Backgrounds",
  cursor: "Cursors",
  button: "Buttons",
  card: "Cards",
};
export const groupLabel = (key: string) => {
  const [family, type] = key.split("/");
  return type ? (TYPE_LABEL[type] ?? typeById(type).name) : (FAMILY_LABEL[family] ?? family);
};
export function mix<T extends { library: string; preview?: string }>(items: T[]): T[] {
  const deal = (list: T[]) => {
    const by = new Map<string, T[]>();
    for (const i of list) by.set(i.library, [...(by.get(i.library) ?? []), i]);
    const queues = [...by.values()];
    const out: T[] = [];
    for (let n = 0; out.length < list.length; n++) for (const q of queues) if (q[n]) out.push(q[n]);
    return out;
  };
  return [...deal(items.filter((i) => i.preview)), ...deal(items.filter((i) => !i.preview))];
}
