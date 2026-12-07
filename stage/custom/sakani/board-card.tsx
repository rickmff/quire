import "@sakaniui/react/tokens.css";
import "@sakaniui/react/style.css";
import { AvatarGroup, Badge, BoardCard, CardMetaItem, Checkbox } from "@sakaniui/react";
import { IconCalendar, IconMessage } from "@sakaniui/react/icons";

export default function BoardCardDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start", width: 320 }}>
      <BoardCard
        leading={<Checkbox />}
        title="Design system update"
        description="Enhance component consistency and usability"
        tags={
          <Badge variant="accent" emphasis="subtle">
            Design
          </Badge>
        }
        meta={
          <>
            <CardMetaItem icon={<IconCalendar size={13} />}>Jan 25</CardMetaItem>
            <CardMetaItem icon={<IconMessage size={13} />}>4</CardMetaItem>
          </>
        }
        assignees={<AvatarGroup size="sm" max={3} avatars={[{ initials: "AC" }, { initials: "DO" }]} />}
      />
    </div>
  );
}
