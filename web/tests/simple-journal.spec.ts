import { describe, it, expect } from "vitest";
import { signedPnl } from "@/lib/signed-pnl";
import { filterBySource, groupByMonth, tradeState } from "@/lib/journal-list";

describe("signedPnl", () => {
  it("takes the sign from the result, not from what was typed", () => {
    expect(signedPnl("50", "WIN")).toBe("50");
    expect(signedPnl("50.25", "LOSS")).toBe("-50.25");
    expect(signedPnl("-50", "LOSS")).toBe("-50");
    expect(signedPnl("-50", "WIN")).toBe("50");
  });
  it("saves break even as zero and never as -0", () => {
    expect(signedPnl("50", "BE")).toBe("0");
    expect(signedPnl("0", "LOSS")).toBe("0");
  });
  it("is blank until there is an amount", () => {
    expect(signedPnl("", "WIN")).toBe("");
    expect(signedPnl("abc", "LOSS")).toBe("");
  });
});

describe("journal list", () => {
  it("counts every trade as either automatic or manual", () => {
    const rows = [{ source: "ea" }, { source: "metaapi" }, { source: "manual" }, { source: null }];
    expect(filterBySource(rows, "all")).toHaveLength(4);
    expect(filterBySource(rows, "auto").map((r) => r.source)).toEqual(["ea", "metaapi"]);
    expect(filterBySource(rows, "manual").map((r) => r.source)).toEqual(["manual", null]);
  });
  it("shows a pending order as pending even when its status says closed", () => {
    expect(tradeState({ status: "closed", order_status: "pending" })).toBe("pending");
    expect(tradeState({ status: "open", order_status: "filled" })).toBe("open");
    expect(tradeState({ status: null, order_status: null })).toBe("closed");
  });
  it("groups by month and keeps the order", () => {
    const rows = ["2026-12-20", "2026-12-02", "2026-11-15"].map((d) => ({ created_at: `${d}T12:00:00Z` }));
    const groups = groupByMonth(rows);
    expect(groups.map((g) => g.title)).toEqual(["December 2026", "November 2026"]);
    expect(groups[0]!.trades).toHaveLength(2);
  });
});
