import type { TradeRow } from "@/lib/types";

export type SourceFilter = "all" | "auto" | "manual";

export const isManualTrade = (t: Pick<TradeRow, "source">) => t.source === "manual" || t.source == null;

export function filterBySource<T extends Pick<TradeRow, "source">>(trades: T[], filter: SourceFilter): T[] {
  if (filter === "all") return trades;
  return trades.filter((t) => isManualTrade(t) === (filter === "manual"));
}

export type TradeState = "open" | "pending" | "closed";

// Pending first: pending orders arrive with status='closed' (DB default), so
// order_status has to be checked before treating a row as closed.
export function tradeState(t: Pick<TradeRow, "status" | "order_status">): TradeState {
  if (t.order_status === "pending" || t.order_status === "modified") return "pending";
  return t.status === "open" ? "open" : "closed";
}

// Month headings for the simple list, in the order the trades arrive (same as
// the mobile app).
export function groupByMonth<T extends { created_at: string }>(trades: T[]): { title: string; trades: T[] }[] {
  const out: { title: string; trades: T[] }[] = [];
  for (const t of trades) {
    const title = new Date(t.created_at).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
    const last = out[out.length - 1];
    if (last && last.title === title) last.trades.push(t);
    else out.push({ title, trades: [t] });
  }
  return out;
}
