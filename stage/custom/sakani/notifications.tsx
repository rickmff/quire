import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { Announcement, NotificationItem } from "@sakaniui/react";
import { IconBell } from "@sakaniui/react/icons";

export default function NotificationsDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start", width: 560 }}>
      <Announcement
        message="Scheduled maintenance tonight, 01:00–02:00 UTC."
        linkLabel="Read more"
        linkHref="#"
        onDismiss={() => {}}
      />
      <Announcement variant="urgent" message="Your card was declined. Update it to avoid interruption." />
      <NotificationItem
        title="Amara Chen mentioned you"
        description="Can you review the Q3 forecast?"
        timestamp="2m ago"
        icon={<IconBell size={16} />}
      />
    </div>
  );
}
