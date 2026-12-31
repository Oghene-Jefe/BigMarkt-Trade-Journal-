"use server";

import { z } from "zod";
import { requireUser } from "@/lib/auth/require-user";
import { cleanWatchlist } from "@/lib/markets";
import { supabaseServer } from "@/lib/supabase/server";

const input = z.array(z.string().max(15)).max(100);

export async function saveWatchlistAction(ids: string[]): Promise<{ ok: boolean }> {
  const parsed = input.safeParse(ids);
  if (!parsed.success) return { ok: false };
  const user = await requireUser();
  const sb = await supabaseServer();
  const { error } = await sb
    .from("market_watchlists")
    .upsert({ user_id: user.id, symbols: cleanWatchlist(parsed.data), updated_at: new Date().toISOString() });
  if (error) console.error("watchlist save failed:", error.message);
  return { ok: !error };
}
