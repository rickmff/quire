import "@cloudflare/kumo/styles/standalone";
import { useId, useState } from "react";
import { Button, DropdownMenu, Input, LayerDialog, Text } from "@cloudflare/kumo";
function LayerDialogActionDemo() {
  const [name, setName] = useState("Production API");
  const [hostname, setHostname] = useState("api.example.com");
  return (
    <LayerDialog.Root>
      <LayerDialog.Trigger render={(props) => <Button {...props}>Open settings</Button>} />
      <LayerDialog.Content>
        <LayerDialog.Title>Configure custom hostname</LayerDialog.Title>
        <LayerDialog.Description>Route requests for this hostname to your Worker.</LayerDialog.Description>
        <LayerDialog.Body>
          <div className="flex flex-col gap-5">
            <Input label="Hostname" onChange={(event) => setHostname(event.target.value)} value={hostname} />
            <Input label="Display name" onChange={(event) => setName(event.target.value)} value={name} />
          </div>
        </LayerDialog.Body>
        <LayerDialog.Actions>
          <LayerDialog.Action disabled={!hostname || !name} onClick={() => void 0}>
            Save hostname
          </LayerDialog.Action>
        </LayerDialog.Actions>
      </LayerDialog.Content>
    </LayerDialog.Root>
  );
}
document.documentElement.dataset.mode = document.documentElement.classList.contains("dark") ? "dark" : "light";
export default LayerDialogActionDemo;
