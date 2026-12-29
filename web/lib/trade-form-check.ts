// The questions every trade needs answered before it can be saved, in the order
// they appear on the form. The browser's own "please choose one" bubble is easy
// to miss on a phone, so the form shows these instead.
export type TradeAnswers = { pair: string; direction: string; result: string; amount: string };

export function missingAnswers(a: TradeAnswers): Partial<Record<"pair" | "direction" | "result" | "pnl", string>> {
  const out: ReturnType<typeof missingAnswers> = {};
  if (!a.pair.trim()) out.pair = "Type what you traded.";
  if (!a.direction) out.direction = "Choose Buy or Sell.";
  if (!a.result) out.result = "Choose Win, Loss or Break even.";
  if (a.result !== "BE" && !a.amount.trim()) out.pnl = "Enter how much you made or lost.";
  return out;
}
