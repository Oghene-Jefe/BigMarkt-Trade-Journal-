import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { supabaseServer } from "@/lib/supabase/server";
import { getActiveAccount } from "@/lib/accounts";
import JournalClient from "./JournalClient";
import NewsFeed from "./NewsFeed";
import type { TradeRow, NewsEvent } from "@/lib/types";
import { JournalHeader } from "@/components/layout/SectionHeaders";

export const dynamic = "force-dynamic";

function parseDate(v: string | string[] | undefined): string | null {
  const s = Array.isArray(v) ? v[0] : v;
  return s ?? null;
}

export default async function JournalPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string | string[]; date?: string | string[] }>;
}) {
  const sp = await searchParams;
  // Old ?view=my_trades / ?view=signals links simply show the full list.
  const showNews = sp.view === "news";
  const initialDate = parseDate(sp.date);

  const sb = await supabaseServer();

  return (
    <div className="space-y-4">
      {/* /journal/imports and /exchanges (Bybit) aren't linked anywhere: that
          feature isn't part of the current rollout. Direct URLs still work.
          See INFRASTRUCTURE.md → Hidden features. */}
      <JournalHeader />

      {showNews ? (
        <div className="space-y-3">
          <Link href="/journal" className="inline-flex items-center gap-1 text-sm text-muted hover:text-white">
            <ArrowLeft size={14} aria-hidden />
            Back to trades
          </Link>
          <NewsView sb={sb} />
        </div>
      ) : (
        <TradesView sb={sb} initialDate={initialDate} />
      )}
    </div>
  );
}

async function TradesView({
  sb,
  initialDate,
}: {
  sb: Awaited<ReturnType<typeof supabaseServer>>;
  initialDate: string | null;
}) {
  const { data: { user } } = await sb.auth.getUser();
  const { activeId } = await getActiveAccount(sb, user!.id);

  let query = sb.from("trades").select("*");
  // Scope the journal to the active account (single source of truth from the
  // global switcher in the shell).
  if (activeId) {
    query = query.eq("broker_account_id", activeId);
  }

  const { data, error } = await query.order("created_at", { ascending: false });

  const trades = (data ?? []) as TradeRow[];

  // Constitution deviation counts per trade — one query, grouped client-side.
  // RLS self-select scopes this to the current user's own violations.
  const violationCounts: Record<string, number> = {};
  const { data: vios } = await sb
    .from("constitution_violations")
    .select("trade_id, rule_key")
    .eq("user_id", user!.id);
  for (const v of (vios ?? []) as { trade_id: string }[]) {
    violationCounts[v.trade_id] = (violationCounts[v.trade_id] ?? 0) + 1;
  }

  if (error) {
    return (
      <div className="rounded-lg border border-loss/30 bg-loss/10 p-8 text-center">
        <p className="text-base font-medium text-loss">Failed to load</p>
        <p className="mt-2 text-sm text-muted">Please refresh the page.</p>
      </div>
    );
  }

  return <JournalClient trades={trades} violationCounts={violationCounts} initialDate={initialDate} />;
}

// Returns [startOfWeekMonday, startOfMondayAfterNext) in UTC as ISO strings.
// We anchor on Monday because Forex Factory's feeds are Mon→Sun, and we
// surface BOTH this week and next week because the cron imports both.
function currentTwoWeekWindow(): { start: string; end: string } {
  const now = new Date();
  const day = now.getUTCDay(); // 0 = Sun, 1 = Mon, ...
  const offsetToMonday = (day + 6) % 7; // Mon→0, Tue→1, ..., Sun→6
  const start = new Date(Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() - offsetToMonday,
    0, 0, 0, 0,
  ));
  const end = new Date(start.getTime() + 14 * 24 * 60 * 60 * 1000);
  return { start: start.toISOString(), end: end.toISOString() };
}

async function NewsView({
  sb,
}: {
  sb: Awaited<ReturnType<typeof supabaseServer>>;
}) {
  const { start, end } = currentTwoWeekWindow();

  const { data, error } = await sb
    .from("news_events")
    .select("*")
    .gte("event_time", start)
    .lt("event_time", end)
    .order("event_time", { ascending: true });

  if (error) {
    return (
      <div className="rounded-lg border border-loss/30 bg-loss/10 p-8 text-center space-y-3">
        <p className="text-sm text-muted">Could not load news. Try again later.</p>
        <a
          href="/journal?view=news"
          className="inline-block rounded-md border border-white/10 bg-panel px-5 py-2 text-xs font-medium text-gold hover:bg-white/5"
        >
          Retry
        </a>
      </div>
    );
  }

  return (
    <NewsFeed
      initial={(data ?? []) as NewsEvent[]}
      windowStart={start}
      windowEnd={end}
    />
  );
}
