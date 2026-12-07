import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { ShareBlock } from "@sakaniui/react/blocks";

export default function ShareDemo() {
  return (
    <ShareBlock
      subtitle="Enterprise roadmap · Note 453"
      owner={{ name: "Amara Okafor" }}
      link="https://acme.com/enterprise/note/453"
      defaultAccess="invited"
    />
  );
}
