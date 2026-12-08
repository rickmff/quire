import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { Avatar, MessageBubble } from "@sakaniui/react";

export default function ChatDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start", width: 480 }}>
      <MessageBubble
        type="received"
        avatar={<Avatar size="sm" initials="AC" />}
        authorName="Amara Chen"
        timestamp="09:14"
      >
        Can you take a look at the Q3 forecast before standup?
      </MessageBubble>
      <MessageBubble type="sent" timestamp="09:16" read>
        Looking now. The marketplace line seems off.
      </MessageBubble>
      <MessageBubble type="system">Amara added Daniel to this conversation</MessageBubble>
    </div>
  );
}
