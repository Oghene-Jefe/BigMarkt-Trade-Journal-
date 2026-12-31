import { describe, expect, it } from "vitest";
import { challengeProgress, newChallengeRow, type ChallengeRecord, type ChallengeTrade } from "@/lib/challenges";

const challenge = (o: Partial<ChallengeRecord>): ChallengeRecord => ({
  id: "c", kind: "streak", goal_target: 5, start_date: "2026-12-07", end_date: null, status: "active", broker_account_id: null, ...o,
}); // 7 December 2026 is a Monday
let n = 0;
const trade = (day: string, o: Partial<ChallengeTrade> = {}): ChallengeTrade => ({
  id: `t${n++}`, created_at: `${day}T10:00:00Z`, close_time: null, pnl: 10, status: "closed", capture_source: "manual",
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
