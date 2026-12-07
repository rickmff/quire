import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { GithubIcon, ProfileCard, XIcon } from "@sakaniui/react";

export default function TeamCardsDemo() {
  return (
    <div style={{ width: 360 }}>
      <ProfileCard
        name="Amara Chen"
        role="Head of Design"
        bio="Ten years turning messy component libraries into systems teams actually use."
        socialLinks={[
          { icon: <XIcon />, label: "X (Twitter)", href: "#" },
          { icon: <GithubIcon />, label: "GitHub", href: "#" },
        ]}
      />
    </div>
  );
}
