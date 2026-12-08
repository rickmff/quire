import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { Accordion, AccordionItem } from "@sakaniui/react";

export default function AccordionDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start", width: 420 }}>
      <Accordion>
        <AccordionItem title="What's included?" defaultOpen>
          Every component and block in the library, plus the Figma file.
        </AccordionItem>
        <AccordionItem title="Can I use it commercially?">Yes, MIT licensed, no attribution required.</AccordionItem>
        <AccordionItem title="Does it support dark mode?">Add the dark class to any container.</AccordionItem>
      </Accordion>
    </div>
  );
}
