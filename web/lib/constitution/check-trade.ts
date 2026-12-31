// Re-checks one saved trade against its owner's trading rules. Best effort: a
// failure never breaks saving a trade. `sb` must be the owner's own session, so
// row level security confirms the trade is theirs. The results are written with
// the service role: people can't delete rule breaks themselves (by design).
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { recomputeViolationsForTrade, type RecomputeTrade } from "./recompute";

const CONSTITUTION_TRADE_FIELDS =
  "id, user_id, broker_account_id, pair, entry_price, stop_loss, take_profit, lot_size, balance_at_open, open_time, close_time, pnl, status";

export async function checkTradeRules(sb: SupabaseClient, tradeId: string, userId: string): Promise<void> {
  try {
    const { data: row } = await sb.from("trades").select(CONSTITUTION_TRADE_FIELDS).eq("id", tradeId).eq("user_id", userId).maybeSingle();
    if (row) await recomputeViolationsForTrade(supabaseAdmin(), row as RecomputeTrade);
  } catch (err) {
    console.error("rule check failed:", err);
  }
}
