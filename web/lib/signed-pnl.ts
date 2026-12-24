export type TradeResult = "WIN" | "LOSS" | "BE";

// The trade form asks "win or loss?" and then "how much?", so nobody has to
// type a minus sign (many phone number pads don't have one). This turns those
// two answers back into the signed P&L that gets saved.
export function signedPnl(amount: string, result: TradeResult | ""): string {
  if (result === "BE") return "0";
  const n = parseFloat(amount);
  if (!Number.isFinite(n)) return "";
  if (n === 0) return "0";
  return String(result === "LOSS" ? -Math.abs(n) : Math.abs(n));
}
