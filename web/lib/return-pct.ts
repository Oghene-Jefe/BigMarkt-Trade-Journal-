// Return % for a trade: P&L ÷ account balance when it opened × 100.
// Same formula as the EA ingest close path and the mobile app. No balance,
// no return %.
export function returnPctFrom(
  pnl: number | null | undefined,
  balanceAtOpen: number | null | undefined,
): number | null {
  if (pnl == null || !Number.isFinite(pnl)) return null;
  if (balanceAtOpen == null || !Number.isFinite(balanceAtOpen) || balanceAtOpen <= 0) return null;
  return (pnl / balanceAtOpen) * 100;
}
