import Link from "next/link";
import type { Route } from "next";
import { Plus } from "lucide-react";
import { supabaseServer } from "@/lib/supabase/server";
import type { TradeRow } from "@/lib/types";
import { EmptyState, LinkButton } from "@/components/ui";
import { JournalHeader } from "@/components/layout/SectionHeaders";
import { getActiveAccount } from "@/lib/accounts";
import { requireUser } from "@/lib/auth/require-user";
import EquityCurveChart from "@/components/analytics/EquityCurveChart";
import DrawdownChart from "@/components/analytics/DrawdownChart";
import WinRateByPairChart from "@/components/analytics/WinRateByPairChart";
import SessionChart from "@/components/analytics/SessionChart";
import SetupGradeChart from "@/components/analytics/SetupGradeChart";
import PsychologyAdvisor from "@/components/analytics/PsychologyAdvisor";
import ReportCardSection from "@/components/reportCard/ReportCardSection";

export const dynamic = "force-dynamic";

// Stats cover the account picked in the header, like Home, the journal and the
// mobile app. ?scope=all adds up every account.
export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ scope?: string | string[] }>;
}) {
  const allAccounts = (await searchParams).scope === "all";
  const user = await requireUser();
  const sb = await supabaseServer();
  const { activeId, accounts } = await getActiveAccount(sb, user.id);
  const activeLabel = accounts.find((a) => a.id === activeId)?.label ?? "This account";

  let query = sb.from("trades").select("*").eq("user_id", user.id);
  if (!allAccounts && activeId) query = query.eq("broker_account_id", activeId);
  const { data, error } = await query;

  const header = (
    <>
      <JournalHeader />
      {accounts.length > 1 ? (
        <ScopePicker activeLabel={activeLabel} allAccounts={allAccounts} />
      ) : null}
    </>
  );

  if (error) {
    return (
      <div className="space-y-6">
        {header}
        <div className="rounded-lg border border-loss/30 bg-loss/10 p-8 text-center">
          <p className="text-base font-medium text-loss">Failed to load</p>
          <p className="mt-2 text-sm text-muted">
            Please refresh the page.
          </p>
        </div>
      </div>
    );
  }

  const trades = ((data ?? []) as TradeRow[]).filter(
    (t) => t.visibility !== "exclude",
  );

  const { data: profile } = await sb
    .from("profiles")
    .select("username, display_name")
    .eq("id", user.id)
    .maybeSingle();

  const emailLocal = (user.email ?? "trader").split("@")[0]!;
  const username: string =
    (profile?.username && profile.username.trim()) ||
    (profile?.display_name && profile.display_name.trim()) ||
    emailLocal;

  if (trades.length === 0) {
    return (
      <div className="space-y-6">
        {header}
        <EmptyState
          title="No data yet"
          description="No trades here yet. Add a trade to see your win rate, growth and best setups."
          action={
            <LinkButton href="/journal/new" icon={<Plus size={14} aria-hidden />}>
              Add trade
            </LinkButton>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="space-y-4">{header}</div>

      <section className="space-y-4">
        <SectionHeading title="Report cards" />
        <ReportCardSection trades={trades} username={username} />
      </section>

      <section className="space-y-4">
        <SectionHeading title="Performance" />
        <EquityCurveChart trades={trades} />
        <DrawdownChart trades={trades} />
      </section>

      <section className="space-y-4">
        <SectionHeading title="Breakdown" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <WinRateByPairChart trades={trades} />
          <SessionChart trades={trades} />
        </div>
        <SetupGradeChart trades={trades} />
      </section>

      <section className="space-y-4">
        <SectionHeading title="Psychology" />
        <PsychologyAdvisor trades={trades} />
      </section>
    </div>
  );
}

function ScopePicker({ activeLabel, allAccounts }: { activeLabel: string; allAccounts: boolean }) {
  const options = [
    { href: "/analytics", label: activeLabel, active: !allAccounts },
    { href: "/analytics?scope=all", label: "All accounts", active: allAccounts },
  ];
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <span className="text-muted">Stats for</span>
      {options.map((o) => (
        <Link
          key={o.href}
          href={o.href as Route}
          aria-current={o.active ? "true" : undefined}
          className={`max-w-[200px] truncate rounded-md border px-3 py-1.5 ${
            o.active ? "border-gold/60 text-gold" : "border-white/10 text-muted hover:text-white"
          }`}
        >
          {o.label}
        </Link>
      ))}
    </div>
  );
}

function SectionHeading({ title }: { title: string }) {
  return (
    <div className="border-b border-gold/40 pb-2">
      <h2 className="text-base font-semibold text-gold">{title}</h2>
    </div>
  );
}
