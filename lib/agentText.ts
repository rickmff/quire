import { typeById } from "@/lib/types";

export function agentText(
  item: { id: string; title: string; type: string; description?: string; docs: string; install?: string },
  site: string,
) {
  return [
    `${item.title} (${site}), ${typeById(item.type).name}.`,
    item.description,
    `Reference: ${item.docs}`,
    item.install && `Install: ${item.install}`,
    !item.id.startsWith("mine/") &&
      `Quire id: ${item.id} (quire_get_component_source in the Quire MCP returns its code)`,
  ]
    .filter(Boolean)
    .join("\n");
}
