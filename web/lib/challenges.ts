// Challenges: how they're set up and how far along they are. Progress is always
// worked out from the trades, so there is nothing to tick off by hand. Shared
// with the mobile app: change it here, then copy it to
// bigmarkt-mobile/src/lib/challenges.ts. Days are UTC on both.
import type { SupabaseClient } from "@supabase/supabase-js";

export type ChallengeKind = "streak" | "rules" | "profit";

export const CHALLENGE_KINDS: { kind: ChallengeKind; title: string; hint: string }[] = [
  { kind: "streak", title: "Journal every day", hint: "Add a trade each weekday. Weekends off don't count against you." },
  { kind: "rules", title: "Follow my rules", hint: "Take trades in a row without breaking your trading rules." },
  { kind: "profit", title: "Reach a profit", hint: "Make a set amount before a date you choose." },
];

export const STREAK_TARGETS = [
  { value: 5, label: "5 days" },
  { value: 10, label: "10 days" },
  { value: 20, label: "20 days" },
];
export const RULES_TARGETS = [
  { value: 5, label: "5 trades" },
  { value: 10, label: "10 trades" },
  { value: 20, label: "20 trades" },
];
export const PROFIT_DAYS = [
  { value: 7, label: "1 week" },
  { value: 30, label: "1 month" },
  { value: 90, label: "3 months" },
];

export type ChallengeRecord = {
  id: string;
  kind: ChallengeKind;
  goal_target: number;
  start_date: string;
  end_date: string | null;
  status: string | null;
  broker_account_id: string | null;
};

export type ChallengeTrade = {
  id: string;
  created_at: string;
  close_time: string | null;
  pnl: number | null;
  status: string | null;
  capture_source: string | null;
  visibility: string | null;
  broker_account_id: string | null;
};

export type ChallengeState = "active" | "done" | "missed" | "stopped";
export type ChallengeProgress = { state: ChallengeState; value: number; best: number; doneOn: string | null };

const DAY = 86_400_000;
const dayOf = (iso: string) => new Date(iso).toISOString().slice(0, 10);
export const addDays = (day: string, n: number) => new Date(Date.parse(day) + n * DAY).toISOString().slice(0, 10);
const isWeekend = (day: string) => [0, 6].includes(new Date(day).getUTCDay());

export function challengeProgress(
  c: ChallengeRecord,
  trades: ChallengeTrade[],
  brokenTradeIds: ReadonlySet<string>,
  today: string,
): ChallengeProgress {
  let value = 0;
  let best = 0;
  let doneOn: string | null = null;
  const reach = (n: number, day: string) => {
    value = n;
    best = Math.max(best, n);
    if (n >= c.goal_target) doneOn ??= day;
  };
  const kept = trades.filter((t) => t.status !== "cancelled");

  if (c.kind === "streak") {
    // Trades added by hand only: automatic ones aren't journaling.
    const days = new Set(kept.filter((t) => t.capture_source == null || t.capture_source === "manual").map((t) => dayOf(t.created_at)));
    for (let d = c.start_date; d <= today; d = addDays(d, 1)) {
      if (days.has(d)) reach(value + 1, d);
      else if (!isWeekend(d) && d !== today) value = 0; // today isn't over yet
    }
  } else {
    const closed = kept
      .filter((t) => (t.status === "closed" || t.status == null) && t.visibility !== "exclude")
      .map((t) => ({ ...t, at: t.close_time ?? t.created_at }))
      .filter((t) => dayOf(t.at) >= c.start_date && (!c.end_date || dayOf(t.at) <= c.end_date))
      .sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
    for (const t of closed) {
      if (c.kind === "rules") reach(brokenTradeIds.has(t.id) ? 0 : value + 1, dayOf(t.at));
      else if (!c.broker_account_id || t.broker_account_id === c.broker_account_id) {
        reach(Math.round((value + (t.pnl ?? 0)) * 100) / 100, dayOf(t.at));
      }
    }
  }

  const state: ChallengeState =
    doneOn || c.status === "completed"
      ? "done"
      : c.status === "abandoned"
        ? "stopped"
        : c.status === "failed" || (c.end_date != null && c.end_date < today)
          ? "missed"
          : "active";
  return { state, value, best, doneOn };
}

export type ChallengeView = ChallengeRecord & { progress: ChallengeProgress; accountLabel: string | null };

const PAGE = 1000;

export async function loadChallenges(
  sb: SupabaseClient,
  userId: string,
): Promise<{ challenges: ChallengeView[]; hasRules: boolean }> {
  const [ch, con, acc] = await Promise.all([
    sb
      .from("challenges")
      .select("id, kind, goal_target, start_date, end_date, status, broker_account_id")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    sb.from("trading_constitutions").select("is_active").eq("user_id", userId).maybeSingle(),
    sb.from("broker_accounts").select("id, label").eq("user_id", userId),
  ]);
  if (ch.error) throw new Error(ch.error.message);
  const records = (ch.data ?? []) as ChallengeRecord[];
  const hasRules = con.data?.is_active === true;
  if (records.length === 0) return { challenges: [], hasRules };

  const since = records.reduce((min, c) => (c.start_date < min ? c.start_date : min), records[0]!.start_date);
  const trades: ChallengeTrade[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await sb
      .from("trades")
      .select("id, created_at, close_time, pnl, status, capture_source, visibility, broker_account_id")
      .eq("user_id", userId)
      .or(`created_at.gte.${since},close_time.gte.${since}`)
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    trades.push(...((data ?? []) as ChallengeTrade[]));
    if ((data ?? []).length < PAGE) break;
  }

  const broken = new Set<string>();
  if (records.some((c) => c.kind === "rules")) {
    const { data, error } = await sb.from("constitution_violations").select("trade_id").eq("user_id", userId).gte("created_at", since);
    if (error) throw new Error(error.message);
    for (const v of (data ?? []) as { trade_id: string }[]) broken.add(v.trade_id);
  }

  const accounts = (acc.data ?? []) as { id: string; label: string }[];
  const today = new Date().toISOString().slice(0, 10);
  return {
    hasRules,
    challenges: records.map((c) => ({
      ...c,
      goal_target: Number(c.goal_target),
      accountLabel: accounts.length > 1 ? (accounts.find((a) => a.id === c.broker_account_id)?.label ?? null) : null,
      progress: challengeProgress({ ...c, goal_target: Number(c.goal_target) }, trades, broken, today),
    })),
  };
}

// The row to save, or what's wrong. The database lets people write only their own.
export function newChallengeRow(
  userId: string,
  input: { kind: ChallengeKind; target: number; days?: number; accountId?: string | null },
): { row: Record<string, unknown> } | { error: string } {
  const { kind, target } = input;
  const start = new Date().toISOString().slice(0, 10);
  const base = {
    user_id: userId,
    kind,
    goal_type: CHALLENGE_KINDS.find((k) => k.kind === kind)?.title ?? kind,
    goal_target: target,
    start_date: start,
    status: "active",
  };
  if (kind === "profit") {
    if (!Number.isFinite(target) || target <= 0 || target > 1_000_000_000) return { error: "Enter how much you want to make." };
    if (!PROFIT_DAYS.some((d) => d.value === input.days)) return { error: "Choose how long you want to take." };
    return { row: { ...base, end_date: addDays(start, input.days!), broker_account_id: input.accountId ?? null } };
  }
  const options = kind === "streak" ? STREAK_TARGETS : kind === "rules" ? RULES_TARGETS : [];
  if (!options.some((o) => o.value === target)) return { error: "Choose a target." };
  return { row: { ...base, end_date: null, broker_account_id: null } };
}
