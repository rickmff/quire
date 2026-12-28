import "@cloudflare/kumo/styles/standalone";
import { useState } from "react";
import { Dialog, Button, Select, Combobox, DropdownMenu } from "@cloudflare/kumo";
import { Warning, X } from "@phosphor-icons/react";
function DialogWithActionsDemo() {
  return (
    <Dialog.Root>
      <Dialog.Trigger render={(p) => <Button {...p}>Save changes</Button>} />
      <Dialog className="p-8">
        <div className="mb-4 flex items-start justify-between gap-4">
          <Dialog.Title className="text-2xl font-semibold">Save changes</Dialog.Title>
          <Dialog.Close
            aria-label="Close"
            render={(props) => <Button {...props} variant="ghost" shape="square" icon={<X />} aria-label="Close" />}
          />
        </div>
        <Dialog.Description className="text-kumo-subtle">
          Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore
          magna aliqua.
        </Dialog.Description>
        <div className="mt-8 flex justify-end gap-2">
          <Dialog.Close
            render={(props) => (
              <Button variant="secondary" {...props}>
                Cancel
              </Button>
            )}
          />
          <Dialog.Close
            render={(props) => (
              <Button variant="primary" {...props}>
                Save
              </Button>
            )}
          />
        </div>
      </Dialog>
    </Dialog.Root>
  );
}
document.documentElement.dataset.mode = document.documentElement.classList.contains("dark") ? "dark" : "light";
export default DialogWithActionsDemo;
