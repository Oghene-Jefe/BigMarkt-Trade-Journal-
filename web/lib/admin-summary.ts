import type { SupabaseClient } from "@supabase/supabase-js";
import { summaryText } from "@/lib/admin-alerts";

// Yesterday in UTC, for the daily Telegram message.
export async function yesterdaySummary(db: SupabaseClient, now = new Date()): Promise<string | null> {
  const to = now.toISOString().slice(0, 10);
  const from = new Date(Date.parse(to) - 86_400_000).toISOString().slice(0, 10);
  const count = { count: "exact" as const, head: true };
  const [seen, signups, trades, support] = await Promise.all([
    db.from("user_activity").select("user_id").eq("day", from),
    db.from("profiles").select("id", count).gte("created_at", from).lt("created_at", to),
    db.from("trades").select("id", count).gte("created_at", from).lt("created_at", to),
    db.from("support_conversations").select("id", count).eq("status", "open"),
  ]);
  const failed = seen.error ?? signups.error ?? trades.error ?? support.error;
  if (failed) {
    console.error("daily summary failed:", failed.message);
    return null; // better no summary than wrong zeros
  }
  return summaryText(from, {
    active: new Set((seen.data ?? []).map((r) => r.user_id)).size,
    signups: signups.count ?? 0,
    trades: trades.count ?? 0,
    openSupport: support.count ?? 0,
  });
}
