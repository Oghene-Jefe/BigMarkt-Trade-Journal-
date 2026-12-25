import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/require-user";
import { supabaseServer } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

// "Connected" means the newest active set of codes has delivered a trade at
// least once. It used to mean "a trade in the last 24 hours", which made a
// quiet weekend look like a broken connection.
export async function GET() {
  const user = await requireUser();
  const sb = await supabaseServer();

  const { data, error } = await sb
    .from("ea_tokens")
    .select("last_used_at")
    .eq("user_id", user.id)
    .is("revoked_at", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: "Failed to check the connection" }, { status: 500 });
  }

  const last_received_at = (data?.last_used_at as string | null | undefined) ?? null;
  return NextResponse.json({ connected: last_received_at !== null, last_received_at });
}
