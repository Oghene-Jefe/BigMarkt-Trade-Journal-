import { Plus } from "lucide-react";
import { PageHeader, LinkButton } from "@/components/ui";
import { COMMUNITY_TABS, JOURNAL_TABS } from "@/lib/nav";
import SectionTabs from "./SectionTabs";

// Shared top of the three Journal pages: title, Add trade, List/Calendar/Stats.
export function JournalHeader() {
  return (
    <div>
      <PageHeader
        title="Journal"
        action={
          <LinkButton href="/journal/new" icon={<Plus size={14} aria-hidden />}>
            Add trade
          </LinkButton>
        }
      />
      <SectionTabs label="Journal views" tabs={JOURNAL_TABS} />
    </div>
  );
}

// Shared top of the three Community pages: Feed/Leaderboard/Discover.
export function CommunityHeader() {
  return (
    <div>
      <PageHeader title="Community" />
      <SectionTabs label="Community views" tabs={COMMUNITY_TABS} />
    </div>
  );
}
