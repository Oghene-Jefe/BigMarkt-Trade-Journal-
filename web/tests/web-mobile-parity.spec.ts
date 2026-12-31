import { describe, it, expect } from "vitest";
import { usernameSchema, tradeSchema } from "@/lib/schemas";
import { computeRiskMoney, findInstrument } from "@/lib/pip-values";
import { returnPctFrom } from "@/lib/return-pct";
import { activeNavKey } from "@/lib/nav";

describe("usernameSchema", () => {
  it("accepts hyphens and underscores, saved lower-case", () => {
    expect(usernameSchema.parse("gold-trader")).toBe("gold-trader");
    expect(usernameSchema.parse(" Jefe_XAU ")).toBe("jefe_xau");
  });
  it("rejects spaces, symbols and bad lengths", () => {
    for (const bad of ["ab", "a".repeat(31), "gold trader", "gold.trader", "a/b"]) {
      expect(usernameSchema.safeParse(bad).success).toBe(false);
    }
  });
});

describe("gold pips", () => {
  it("counts a $10 move as 100 pips", () => {
    expect(10 * findInstrument("XAUUSD")!.pipFactor).toBe(100);
  });
  it("keeps the money at risk unchanged: $10 stop at 0.1 lot = $100", () => {
    const { riskMoney } = computeRiskMoney({ entry: 4000, stopLoss: 3990, lot: 0.1, pair: "XAUUSD" });
    expect(riskMoney).toBeCloseTo(100);
  });
});

describe("return %", () => {
  it("is P&L over the balance at open", () => {
    expect(returnPctFrom(50, 1000)).toBe(5);
    expect(returnPctFrom(-25, 1000)).toBe(-2.5);
    expect(returnPctFrom(0, 1000)).toBe(0);
  });
  it("is empty without a usable balance", () => {
    for (const b of [null, undefined, 0, -5, NaN]) expect(returnPctFrom(50, b)).toBeNull();
  });
  it("accepts a blank balance on the trade form but not zero", () => {
    const base = { pair: "EURUSD", direction: "BUY", result: "WIN", pnl: 10 };
    expect(tradeSchema.safeParse({ ...base, balance_at_open: null }).success).toBe(true);
    expect(tradeSchema.safeParse({ ...base, balance_at_open: 0 }).success).toBe(false);
  });
});

describe("activeNavKey", () => {
  it.each([
    ["/dashboard", "home"],
    ["/journal/abc/edit", "journal"],
    ["/analytics", "journal"],
    ["/leaderboard", "me"],
    ["/feed", "me"],
    ["/markets", "markets"],
    ["/accounts/1", "me"],
    ["/admin/users", "me"],
    ["/me", "me"],
  ])("%s belongs to %s", (path, key) => {
    expect(activeNavKey(path)).toBe(key);
  });
});
