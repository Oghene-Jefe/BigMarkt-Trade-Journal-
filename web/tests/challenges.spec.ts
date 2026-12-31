import { describe, expect, it } from "vitest";
import { challengeProgress, growLevels, growProgress, growTradeRow, newChallengeRow, readAmount, type ChallengeRecord, type ChallengeTrade } from "@/lib/challenges";

const challenge = (o: Partial<ChallengeRecord>): ChallengeRecord => ({
  id: "c", kind: "streak", goal_target: 5, start_date: "2026-12-07", end_date: null, status: "active", broker_account_id: null,
  start_amount: null, risk_pct: null, reward_ratio: null, max_loss_pct: null, ...o,
}); // 7 December 2026 is a Monday
let n = 0;
const trade = (day: string, o: Partial<ChallengeTrade> = {}): ChallengeTrade => ({
  id: `t${n++}`, pair: "XAUUSD", challenge_id: null, created_at: `${day}T10:00:00Z`, close_time: null, pnl: 10, status: "closed", capture_source: "manual",
  visibility: "private", broker_account_id: "a", ...o,
});
const none = new Set<string>();

describe("journaling streak", () => {
  const days = (...d: number[]) => d.map((x) => trade(`2026-12-${String(x).padStart(2, "0")}`));
  it("carries over a weekend", () => {
    const p = challengeProgress(challenge({}), days(10, 11, 14), none, "2026-12-14");
    expect(p).toMatchObject({ state: "active", value: 3 });
  });
  it("counts a weekend trade and two trades in a day once", () => {
    expect(challengeProgress(challenge({}), days(11, 11, 12), none, "2026-12-13").value).toBe(2);
  });
  it("breaks after a missed weekday but not before today is over", () => {
    expect(challengeProgress(challenge({}), days(7, 8), none, "2026-12-09").value).toBe(2);
    expect(challengeProgress(challenge({}), days(7, 8), none, "2026-12-10")).toMatchObject({ value: 0, best: 2 });
  });
  it("stays done once reached", () => {
    const p = challengeProgress(challenge({}), days(7, 8, 9, 10, 11), none, "2026-12-20");
    expect(p).toMatchObject({ state: "done", doneOn: "2026-12-11" });
  });
  it("ignores automatic and cancelled trades", () => {
    const t = [trade("2026-12-07", { capture_source: "ea" }), trade("2026-12-07", { status: "cancelled" })];
    expect(challengeProgress(challenge({}), t, none, "2026-12-07").value).toBe(0);
  });
});

describe("following rules", () => {
  it("starts again after a broken rule", () => {
    const t = ["07", "08", "09", "10"].map((d) => trade(`2026-12-${d}`));
    const p = challengeProgress(challenge({ kind: "rules" }), t, new Set([t[1]!.id]), "2026-12-10");
    expect(p).toMatchObject({ value: 2, best: 2, state: "active" });
  });
});

describe("profit goal", () => {
  const c = challenge({ kind: "profit", goal_target: 100, end_date: "2026-12-14", broker_account_id: "a" });
  it("adds up one account within the dates", () => {
    const t = [
      trade("2026-12-08", { pnl: 80 }), trade("2026-12-09", { pnl: -30.25 }), trade("2026-12-09", { pnl: 500, broker_account_id: "b" }),
      trade("2026-12-06", { pnl: 500 }), trade("2026-12-15", { pnl: 500 }), trade("2026-12-08", { pnl: 500, visibility: "exclude" }),
      trade("2026-12-08", { pnl: 500, status: "open" }),
    ];
    expect(challengeProgress(c, t, none, "2026-12-14")).toMatchObject({ value: 49.75, state: "active" });
    expect(challengeProgress(c, t, none, "2026-12-15").state).toBe("missed");
  });
  it("uses the close time when there is one", () => {
    const t = [trade("2026-12-01", { pnl: 120, close_time: "2026-12-08T09:00:00Z" })];
    expect(challengeProgress(c, t, none, "2026-12-09")).toMatchObject({ state: "done", doneOn: "2026-12-08" });
  });
  it("keeps a stopped one stopped", () => {
    expect(challengeProgress({ ...c, status: "abandoned" }, [], none, "2026-12-09").state).toBe("stopped");
  });
});

describe("newChallengeRow", () => {
  it("only takes the offered targets", () => {
    expect(newChallengeRow("u", { kind: "streak", target: 3 })).toHaveProperty("error");
    expect(newChallengeRow("u", { kind: "profit", target: -5, days: 30 })).toHaveProperty("error");
    expect(newChallengeRow("u", { kind: "profit", target: 500 })).toHaveProperty("error");
  });
  it("gives only profit goals an end date", () => {
    expect(newChallengeRow("u", { kind: "rules", target: 10 })).toMatchObject({ row: { end_date: null, user_id: "u" } });
    expect(newChallengeRow("u", { kind: "profit", target: 500, days: 7, accountId: "a" })).toMatchObject({ row: { broker_account_id: "a" } });
  });
});

describe("grow my account", () => {
  const plan = { start: 20, riskPct: 20, ratio: 2, target: 1000 };
  const c = challenge({ kind: "grow", goal_target: 1000, start_amount: 20, risk_pct: 20, reward_ratio: 2 });
  const after = (...pnl: number[]) =>
    growProgress(c, pnl.map((p, i) => trade(`2026-12-${String(i + 7).padStart(2, "0")}`, { pnl: p, challenge_id: "c" })));

  it("lists the levels to the target", () => {
    const made = growLevels(plan);
    if ("error" in made) throw new Error(made.error);
    expect(made.levels).toHaveLength(12);
    expect(made.levels.slice(0, 3)).toEqual([
      { level: 1, start: 20, risk: 4, aim: 8, end: 28 },
      { level: 2, start: 28, risk: 5.6, aim: 11.2, end: 39.2 },
      { level: 3, start: 39.2, risk: 7.84, aim: 15.68, end: 54.88 },
    ]);
    expect(made.levels.at(-1)!.end).toBe(1000);
    expect(growLevels({ ...plan, target: 10000 })).toMatchObject({ levels: { length: 19 } });
  });
  it("moves up on every target met, all the way", () => {
    const made = growLevels(plan);
    const p = after(...("levels" in made ? made.levels.map((l) => l.aim) : []));
    expect(p.grow.results.map((r) => r.to)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 12]);
    expect(p).toMatchObject({ state: "done", value: 1000 });
  });
  it("drops back a level after a loss, with a smaller risk", () => {
    const { grow } = after(8, 11.2, -7.84);
    expect(grow).toMatchObject({ balance: 31.36, level: 2, risk: 6.27, aim: 12.54, nextAt: 39.2 });
    expect(grow.message).toBe("That loss takes you back to level 2.");
    expect(after(8, 11.2, -7.84, 12.54).grow.level).toBe(3);
  });
  it("repeats level 1 after losing there", () => {
    expect(after(-4).grow).toMatchObject({ balance: 16, level: 1, risk: 3.2, message: "Repeat level 1. Your risk is adjusted to your balance." });
  });
  it("stays when a win is below the target and skips when well above", () => {
    expect(after(5).grow).toMatchObject({ level: 1, message: "Good win, but below the target. $3.00 more gets you to level 2." });
    expect(after(40).grow).toMatchObject({ level: 4, message: "Big win! You skip ahead to level 4, and $16.83 more gets you to level 5." });
    expect(after(34.88).grow.message).toBe("Big win! You skip ahead to level 4.");
  });
  it("says how far into a level a win lands", () => {
    const own = { ...c, goal_target: 10000, risk_pct: 25 };
    expect(growProgress(own, [trade("2026-12-07", { pnl: 24, challenge_id: "c" })]).grow).toMatchObject({
      level: 2, balance: 44, risk: 11, aim: 22, nextAt: 45,
      message: "Level 1 done. You're on level 2, and $1.00 more gets you to level 3.",
    });
  });
  it("ends when the money is gone, and ignores later trades", () => {
    expect(after(-20, 500)).toMatchObject({ state: "missed", value: 0 });
    expect(after(980, -900)).toMatchObject({ state: "done", value: 1000 });
  });
  it("counts only its own trades", () => {
    expect(growProgress(c, [trade("2026-12-08", { pnl: 500 }), trade("2026-12-08", { pnl: 500, challenge_id: "other" })]).value).toBe(20);
  });
  it("refuses plans that don't work", () => {
    for (const bad of [{ start: 0 }, { target: 20 }, { riskPct: 60 }, { riskPct: NaN }, { ratio: 0 }, { riskPct: 0.5, ratio: 0.5 }]) {
      expect(growLevels({ ...plan, ...bad })).toHaveProperty("error");
    }
    expect(newChallengeRow("u", { kind: "grow", target: 1000, start: 20, riskPct: 20, ratio: 2, accountId: "a" })).toMatchObject({
      row: { kind: "grow", start_amount: 20, risk_pct: 20, reward_ratio: 2, goal_target: 1000, end_date: null, broker_account_id: "a" },
    });
  });
  it("saves a result as a journal trade", () => {
    const t = { pair: " xauusd ", direction: "BUY", outcome: "LOSS", amount: 7.84 };
    expect(growTradeRow("u", { id: "c", accountId: "a" }, t)).toMatchObject({ row: { pair: "XAUUSD", pnl: -7.84, challenge_id: "c", result: "LOSS" } });
    expect(growTradeRow("u", { id: "c", accountId: "a" }, { ...t, amount: NaN })).toHaveProperty("error");
    expect(growTradeRow("u", { id: "c", accountId: "a" }, { ...t, outcome: "BE", amount: NaN })).toMatchObject({ row: { pnl: 0 } });
  });
  it("reads typed amounts", () => {
    expect(["1,000", "$20", "7,84", "1,500.50", "20%", "10000"].map(readAmount)).toEqual([1000, 20, 7.84, 1500.5, 20, 10000]);
    expect(readAmount("")).toBeNaN();
  });
});

describe("prop firm challenge", () => {
  const c = challenge({ kind: "prop", goal_target: 110000, start_amount: 100000, risk_pct: 1, reward_ratio: 2, max_loss_pct: 10 });
  const after = (...pnl: number[]) =>
    growProgress(c, pnl.map((p, i) => trade(`2026-12-${String(i + 7).padStart(2, "0")}`, { pnl: p, challenge_id: "c" })));

  it("saves the target as a balance", () => {
    expect(newChallengeRow("u", { kind: "prop", target: 10, start: 100000, riskPct: 1, ratio: 2, maxLossPct: 10 })).toMatchObject({
      row: { kind: "prop", goal_target: 110000, max_loss_pct: 10, risk_pct: 1 },
    });
  });
  it("needs a target and a loss limit that make sense", () => {
    const ok = { kind: "prop" as const, target: 10, start: 100000, riskPct: 1, ratio: 2, maxLossPct: 10 };
    for (const bad of [{ target: 0 }, { maxLossPct: undefined }, { maxLossPct: 0.5 }]) expect(newChallengeRow("u", { ...ok, ...bad })).toHaveProperty("error");
  });
  it("keeps the risk the same at every level", () => {
    const { grow } = after();
    expect(grow.levels).toHaveLength(5);
    expect(grow.levels.every((l) => l.risk === 1000 && l.aim === 2000)).toBe(true);
    expect(after(2000, 2000).grow).toMatchObject({ level: 3, risk: 1000, aim: 2000, failAt: 90000 });
    expect(after(-1000).grow).toMatchObject({ balance: 99000, level: 1, risk: 1000, aim: 2000, message: "Repeat level 1. Your risk stays the same." });
  });
  it("drops back a level after a loss", () => {
    expect(after(2000, 2000, -1000).grow).toMatchObject({ balance: 103000, level: 2 });
  });
  it("passes at the target and fails at the limit", () => {
    expect(after(2000, 2000, 2000, 2000, 2000)).toMatchObject({ state: "done", value: 110000 });
    expect(after(...Array(9).fill(-1000)).state).toBe("active");
    expect(after(...Array(10).fill(-1000)).state).toBe("missed");
  });
});
