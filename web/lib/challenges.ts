// Challenges: how they're set up and how far along they are. Progress is always
// worked out from the trades, so there is nothing to tick off by hand. Shared
// with the mobile app: change it here, then copy it to
// bigmarkt-mobile/src/lib/challenges.ts. Days are UTC on both.
import type { SupabaseClient } from "@supabase/supabase-js";

export type ChallengeKind = "grow" | "prop" | "streak" | "rules" | "profit";

export const CHALLENGE_KINDS: { kind: ChallengeKind; title: string; tab: string; hint: string }[] = [
  { kind: "grow", title: "Grow my account", tab: "Grow", hint: "Turn a small balance into a big one, level by level. Each win raises the next trade." },
  { kind: "prop", title: "Pass a prop firm challenge", tab: "Prop firm", hint: "Risk the same amount on every trade until you reach the profit target." },
  { kind: "streak", title: "Journal every day", tab: "Streak", hint: "Add a trade each weekday. Weekends off don't count against you." },
  { kind: "rules", title: "Follow my rules", tab: "Rules", hint: "Take trades in a row without breaking your trading rules." },
  { kind: "profit", title: "Reach a profit", tab: "Profit", hint: "Make a set amount before a date you choose." },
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
  // "grow" and "prop" only
  start_amount: number | null;
  risk_pct: number | null;
  reward_ratio: number | null;
  max_loss_pct: number | null; // "prop" only
};

export type ChallengeTrade = {
  id: string;
  pair: string | null;
  challenge_id: string | null;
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

// ---- Grow my account, and prop firm challenges ----------------------------
// Risk a fixed % on each trade, for a fixed reward. Every win from the start of
// a level reaches the next one. The level always matches the balance, so a loss
// drops back and a big win skips ahead. "grow" compounds: the % is of the
// balance now. "prop" doesn't: the % is always of the starting balance, and the
// challenge fails at a loss limit.

export const hasLevels = (kind: ChallengeKind) => kind === "grow" || kind === "prop";

const cents = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
export const fmtCash = (n: number) =>
  `${n < 0 ? "-" : ""}$${Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// What someone typed: "1,000", "$20", or a decimal comma from a phone keyboard.
export function readAmount(text: string): number {
  const t = text.replace(/[\s$%]/g, "");
  if (!t) return NaN;
  if (t.includes(".") || /^\d{1,3}(,\d{3})+$/.test(t)) return Number(t.replace(/,/g, ""));
  return Number(t.replace(",", "."));
}

export type GrowPlan = {
  start: number;
  riskPct: number;
  ratio: number;
  target: number; // balance to reach
  maxLossPct?: number; // set for "prop" only, which also fixes the risk
};

// What the setup form asks for. "prop" gives its target as a % profit.
export type GrowInputs = { start: number; target: number; riskPct: number; ratio: number; maxLossPct: number };
export function growPlanOf(kind: ChallengeKind, i: GrowInputs): GrowPlan {
  const { start, riskPct, ratio } = i;
  return kind === "prop"
    ? { start, riskPct, ratio, target: cents(start * (1 + i.target / 100)), maxLossPct: i.maxLossPct }
    : { start, riskPct, ratio, target: i.target };
}

export type GrowLevel = { level: number; start: number; risk: number; aim: number; end: number };

export const REWARD_RATIOS = [1, 2, 3];
const MAX_LEVELS = 100;

function growStep(balance: number, p: GrowPlan) {
  const base = p.maxLossPct == null ? balance : p.start;
  const risk = cents((base * p.riskPct) / 100);
  return { risk, aim: Math.min(cents((base * p.riskPct * p.ratio) / 100), cents(p.target - balance)) };
}

// Every level from the start to the target, or what's wrong with the plan.
export function growLevels(p: GrowPlan): { levels: GrowLevel[] } | { error: string } {
  if (!(p.start >= 1 && p.start <= 10_000_000)) return { error: "Enter a starting amount of $1 or more." };
  if (p.maxLossPct != null && !(p.target > p.start)) return { error: "Enter a profit target above 0%." };
  if (!(p.target > p.start && p.target <= 1_000_000_000)) return { error: "Your target needs to be more than your starting amount." };
  if (!(p.riskPct >= 0.5 && p.riskPct <= 50)) return { error: "Enter a risk between 0.5% and 50%." };
  if (!(p.ratio >= 0.5 && p.ratio <= 20)) return { error: "Enter a reward between 0.5 and 20." };
  if (p.maxLossPct != null && !(p.maxLossPct >= p.riskPct && p.maxLossPct <= 100)) {
    return { error: "Your maximum loss needs to be at least the risk on one trade." };
  }
  const levels: GrowLevel[] = [];
  let start = cents(p.start);
  while (start < p.target) {
    const { risk, aim } = growStep(start, p);
    if (levels.length === MAX_LEVELS || risk <= 0 || aim <= 0) {
      return { error: `That would take more than ${MAX_LEVELS} levels. Try a lower target, or a higher risk or reward.` };
    }
    const end = cents(start + aim);
    levels.push({ level: levels.length + 1, start, risk, aim, end });
    start = end;
  }
  return { levels };
}

export type GrowResult = { id: string; pair: string | null; pnl: number; from: number; to: number; balance: number };
export type GrowProgress = {
  levels: GrowLevel[];
  balance: number;
  level: number;
  risk: number; // for the next trade, from the balance now
  aim: number;
  nextAt: number; // balance that completes this level
  failAt: number | null; // "prop": balance that fails the challenge
  results: GrowResult[]; // oldest first
  message: string;
};

export function growProgress(c: ChallengeRecord, trades: ChallengeTrade[]): ChallengeProgress & { grow: GrowProgress } {
  const plan = { start: Number(c.start_amount), riskPct: Number(c.risk_pct), ratio: Number(c.reward_ratio), target: c.goal_target } as GrowPlan;
  if (c.kind === "prop") plan.maxLossPct = Number(c.max_loss_pct);
  const failAt = plan.maxLossPct == null ? null : cents(plan.start * (1 - plan.maxLossPct / 100));
  const made = growLevels(plan);
  const levels = "levels" in made ? made.levels : [];
  const levelAt = (b: number) => Math.max(1, levels.filter((l) => l.start <= b).length);

  let balance = cents(plan.start);
  let best = balance;
  let doneOn: string | null = null;
  const results: GrowResult[] = [];
  const mine = trades
    .filter((t) => t.challenge_id === c.id && t.status !== "cancelled" && t.pnl != null)
    .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
  const spent = () => (failAt == null ? cents((balance * plan.riskPct) / 100) <= 0 : balance <= failAt);
  for (const t of mine) {
    const from = levelAt(balance);
    balance = cents(balance + Number(t.pnl));
    best = Math.max(best, balance);
    results.push({ id: t.id, pair: t.pair, pnl: Number(t.pnl), from, to: levelAt(balance), balance });
    if (balance >= plan.target) doneOn = dayOf(t.created_at);
    if (doneOn || spent()) break;
  }

  const level = levelAt(balance);
  const nextAt = levels[level - 1]?.end ?? plan.target;
  const state: ChallengeState = doneOn ? "done" : c.status === "abandoned" ? "stopped" : spent() ? "missed" : "active";
  const { risk, aim } = doneOn ? { risk: 0, aim: 0 } : growStep(Math.max(0, balance), plan);
  return {
    state,
    value: balance,
    best,
    doneOn,
    grow: { levels, balance, level, risk, aim, nextAt, failAt, results, message: growMessage(results.at(-1), levels, balance, nextAt, failAt != null) },
  };
}

function growMessage(last: GrowResult | undefined, levels: GrowLevel[], balance: number, nextAt: number, fixed: boolean): string {
  if (!last) return "";
  const { from, to, pnl } = last;
  const left = `${fmtCash(cents(nextAt - balance))} more ${to === levels.length ? "finishes the challenge" : `gets you to level ${to + 1}`}`;
  // Moved up, but the win didn't land exactly on the start of a level: say how
  // far into it they are, or it reads as if they should be one level higher.
  const partway = balance > (levels[to - 1]?.start ?? 0);
  if (to > from + 1) return `Big win! You skip ahead to level ${to}${partway ? `, and ${left}` : ""}.`;
  if (to > from) return `Level ${from} done. ${partway ? `You're on level ${to}, and ${left}` : `Go to level ${to}`}.`;
  if (to < from) return `That loss takes you back to level ${to}.`;
  if (pnl > 0) return `Good win, but below the target. ${left}.`;
  return pnl < 0 ? `Repeat level ${to}. ${fixed ? "Your risk stays the same." : "Your risk is adjusted to your balance."}` : `Break even. Repeat level ${to}.`;
}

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

export type ChallengeView = ChallengeRecord & { progress: ChallengeProgress; grow: GrowProgress | null; accountLabel: string | null };

// What Home shows: running challenges, plus any in `seen` that have just finished.
export const homeChallenges = (all: ChallengeView[], seen: readonly string[]) =>
  all.filter(({ id, progress: { state } }) => state === "active" || (seen.includes(id) && state !== "stopped"));

const PAGE = 1000;

export async function loadChallenges(
  sb: SupabaseClient,
  userId: string,
): Promise<{ challenges: ChallengeView[]; hasRules: boolean }> {
  const [ch, con, acc] = await Promise.all([
    sb
      .from("challenges")
      .select("id, kind, goal_target, start_date, end_date, status, broker_account_id, start_amount, risk_pct, reward_ratio, max_loss_pct")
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
      .select("id, pair, challenge_id, created_at, close_time, pnl, status, capture_source, visibility, broker_account_id")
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
    challenges: records.map((raw) => {
      const c = { ...raw, goal_target: Number(raw.goal_target) };
      const { grow, ...progress } = hasLevels(c.kind) ? growProgress(c, trades) : { ...challengeProgress(c, trades, broken, today), grow: null };
      return {
        ...c,
        progress,
        grow,
        accountLabel: accounts.length > 1 ? (accounts.find((a) => a.id === c.broker_account_id)?.label ?? null) : null,
      };
    }),
  };
}

// The row to save, or what's wrong. The database lets people write only their own.
export function newChallengeRow(
  userId: string,
  input: { kind: ChallengeKind; target: number; days?: number; accountId?: string | null; start?: number; riskPct?: number; ratio?: number; maxLossPct?: number },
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
  if (hasLevels(kind)) {
    const { start: from = NaN, riskPct = NaN, ratio = NaN, maxLossPct = NaN } = input;
    const plan = growPlanOf(kind, { start: from, target, riskPct, ratio, maxLossPct });
    const made = growLevels(plan);
    if ("error" in made) return made;
    return {
      row: {
        ...base,
        goal_target: cents(plan.target),
        start_amount: cents(plan.start),
        risk_pct: plan.riskPct,
        reward_ratio: plan.ratio,
        max_loss_pct: plan.maxLossPct ?? null,
        end_date: null,
        broker_account_id: input.accountId ?? null,
      },
    };
  }
  if (kind === "profit") {
    if (!Number.isFinite(target) || target <= 0 || target > 1_000_000_000) return { error: "Enter how much you want to make." };
    if (!PROFIT_DAYS.some((d) => d.value === input.days)) return { error: "Choose how long you want to take." };
    return { row: { ...base, end_date: addDays(start, input.days!), broker_account_id: input.accountId ?? null } };
  }
  const options = kind === "streak" ? STREAK_TARGETS : kind === "rules" ? RULES_TARGETS : [];
  if (!options.some((o) => o.value === target)) return { error: "Choose a target." };
  return { row: { ...base, end_date: null, broker_account_id: null } };
}

export type GrowOutcome = "WIN" | "LOSS" | "BE";

// One result entered on a challenge with levels, as the journal trade it's saved as.
export function growTradeRow(
  userId: string,
  c: { id: string; accountId: string | null },
  input: { pair: string; direction: string; outcome: string; amount: number },
): { row: Record<string, unknown> } | { error: string } {
  const pair = input.pair.trim().toUpperCase();
  const { direction, outcome, amount } = input;
  if (!pair || pair.length > 20) return { error: "Enter what you traded." };
  if (direction !== "BUY" && direction !== "SELL") return { error: "Choose Buy or Sell." };
  if (outcome !== "WIN" && outcome !== "LOSS" && outcome !== "BE") return { error: "Choose Won, Lost or Break even." };
  if (outcome !== "BE" && !(amount >= 0.01 && amount <= 1_000_000_000)) return { error: "Enter how much you won or lost." };
  if (!c.accountId) return { error: "Choose an account first." };
  return {
    row: {
      user_id: userId,
      broker_account_id: c.accountId,
      challenge_id: c.id,
      pair,
      direction,
      result: outcome,
      pnl: outcome === "BE" ? 0 : outcome === "WIN" ? cents(amount) : -cents(amount),
      visibility: "private",
      trade_visibility: "private",
      source: "manual",
      verified: false,
    },
  };
}
