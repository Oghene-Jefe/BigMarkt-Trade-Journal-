import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { verifyCronAuth } from "@/lib/cron/auth";
import { ACTIVITY_KEEP_DAYS } from "@/lib/activity";
import { yesterdaySummary } from "@/lib/admin-summary";
import { sendTelegram, sendWaitingAlerts, telegramReady } from "@/lib/telegram";

// Vercel cron — runs daily at 03:00 UTC.
// Prunes three housekeeping tables that grow unbounded without
// periodic cleanup:
//   • ea_request_nonces  — replay-protection nonces older than 10 minutes
//   • abuse_log          — rate-limit ledger entries older than 7 days
//   • user_activity      — visits older than 90 days, as the privacy policy says
// Both RPCs are SECURITY DEFINER and revoked from public; must be called
// via the service role. Protected by CRON_SECRET via `verifyCronAuth`
// (constant-time compare — audit findings H-8 + H-9).

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const authErr = verifyCronAuth(req);
  if (authErr) return authErr;

  const sb = supabaseAdmin();

  const oldest = new Date(Date.now() - ACTIVITY_KEEP_DAYS * 86_400_000).toISOString().slice(0, 10);
  const [noncesRes, abuseRes, activityRes] = await Promise.all([
    sb.rpc("cleanup_ea_request_nonces"),
    sb.rpc("cleanup_abuse_log"),
    sb.from("user_activity").delete({ count: "exact" }).lt("day", oldest),
  ]);

  if (noncesRes.error) {
    console.error("Cron cleanup: cleanup_ea_request_nonces failed", noncesRes.error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
  if (abuseRes.error) {
    console.error("Cron cleanup: cleanup_abuse_log failed", abuseRes.error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }

  if (activityRes.error) {
    console.error("Cron cleanup: user_activity failed", activityRes.error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }

  const noncesDeleted = noncesRes.data as number;
  const abuseDeleted = abuseRes.data as number;

  console.log(
    `Cron cleanup complete: ea_request_nonces=${noncesDeleted} rows deleted, ` +
      `abuse_log=${abuseDeleted} rows deleted`,
  );

  // Telegram: old alerts out, anything missed sent, then yesterday's summary.
  // Trouble here is logged and never fails the cleanup.
  const { error: alertsError } = await sb
    .from("admin_alerts")
    .delete()
    .lt("created_at", new Date(Date.now() - 30 * 86_400_000).toISOString());
  if (alertsError) console.error("Cron cleanup: admin_alerts failed", alertsError);
  if (telegramReady()) {
    await sendWaitingAlerts(sb);
    const summary = await yesterdaySummary(sb);
    if (summary) await sendTelegram(summary);
  }

  return NextResponse.json({
    ea_request_nonces_deleted: noncesDeleted,
    abuse_log_deleted: abuseDeleted,
    user_activity_deleted: activityRes.count ?? 0,
  });
}
