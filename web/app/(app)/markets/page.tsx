import type { Metadata } from "next";
import { Lock } from "lucide-react";
import { requireUser } from "@/lib/auth/require-user";
import { cleanWatchlist, DEFAULT_WATCHLIST } from "@/lib/markets";
import { supabaseServer } from "@/lib/supabase/server";
import MarketsClient from "./MarketsClient";

export const metadata: Metadata = { title: "Markets" };
export const dynamic = "force-dynamic";

export default async function MarketsPage() {
  const user = await requireUser();
  const sb = await supabaseServer();
  const access = await sb.rpc("can_use_feature", { p_feature: "markets" });
  if (access.error) console.error("markets access check failed:", access.error.message);
  if (access.data !== true) return <AwaitingApproval />;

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

// Shown until the switch in feature_access opens Markets to everyone.
function AwaitingApproval() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-xl font-medium text-white">Markets</h1>
      <div className="mt-6 flex flex-col items-center rounded-lg border border-white/10 bg-panel px-6 py-12 text-center">
        <Lock size={28} aria-hidden className="text-gold" />
        <h2 className="mt-4 text-lg font-medium text-white">Awaiting approval</h2>
        <p className="mt-2 max-w-sm text-sm text-muted">
          Soon you&apos;ll be able to follow live prices here for the markets you trade. We&apos;ll open it as soon as it&apos;s approved.
        </p>
      </div>
    </div>
  );
}
