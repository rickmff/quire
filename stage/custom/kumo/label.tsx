import "@cloudflare/kumo/styles/standalone";
import { Label, Input, Select, Checkbox, KumoLocaleProvider } from "@cloudflare/kumo";
function LabelBasicDemo() {
  return (
    <div className="flex flex-col gap-4">
      <Label>Default Label</Label>
      <Label showOptional>Optional Label</Label>
      <Label tooltip="More information about this field">Label with Tooltip</Label>
      <KumoLocaleProvider
        translations={{
          label: {
            optional: "(opcional)",
            tooltip: "Mais informa\xE7\xF5es",
          },
        }}
      >
        <Label showOptional>Rótulo traduzido</Label>
        <Label tooltip="Mais informações sobre este campo">Rótulo com dica</Label>
      </KumoLocaleProvider>
    </div>
  );
}
document.documentElement.dataset.mode = document.documentElement.classList.contains("dark") ? "dark" : "light";
export default LabelBasicDemo;
