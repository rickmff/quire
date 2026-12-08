import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { FaqBlock } from "@sakaniui/react/blocks";

export default function ContentSectionsDemo() {
  return (
    <FaqBlock
      title="Frequently asked questions"
      items={[
        { question: "Is Sakani free?", answer: "Yes. Every component and block is MIT licensed." },
        {
          question: "Does it match the Figma file?",
          answer: "Component by component, with the same variants, states and tokens.",
        },
        {
          question: "Can I theme it?",
          answer: "Components bind only to semantic tokens, so the whole library re-themes from one place.",
        },
      ]}
    />
  );
}
