import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/require-user";
import { cleanWatchlist, DEFAULT_WATCHLIST } from "@/lib/markets";
import { supabaseServer } from "@/lib/supabase/server";
import MarketsClient from "./MarketsClient";

export const metadata: Metadata = { title: "Markets" };
export const dynamic = "force-dynamic";

export default async function MarketsPage() {
  const user = await requireUser();
  const sb = await supabaseServer();
  const { data, error } = await sb.from("market_watchlists").select("symbols").eq("user_id", user.id).maybeSingle();
  if (error) console.error("watchlist load failed:", error.message);

  return (
    <MarketsClient
      initial={data ? cleanWatchlist((data.symbols ?? []) as string[]) : DEFAULT_WATCHLIST}
      // Editing a list we couldn't load would overwrite the real one.
      canEdit={!error}
    />
  );
}
