import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { ActivityFeed, ActivityFeedHighlight } from "@sakaniui/react";
import { IconMessage, IconUserPlus } from "@sakaniui/react/icons";

const items = [
  {
    actor: "Amara Chen",
    description: (
      <>
        commented on <ActivityFeedHighlight>Q3 forecast</ActivityFeedHighlight>
      </>
    ),
    timestamp: "2m ago",
    icon: <IconMessage size={16} />,
  },
  {
    actor: "Daniel Osei",
    description: (
      <>
        invited <ActivityFeedHighlight>Priya Raman</ActivityFeedHighlight>
      </>
    ),
    timestamp: "1h ago",
    icon: <IconUserPlus size={16} />,
  },
];

export default function ActivityFeedDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start", width: 420 }}>
      <ActivityFeed items={items} />
    </div>
  );
}
