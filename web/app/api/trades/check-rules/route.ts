// The mobile app saves trades straight to the database, so it calls this
// afterwards to have the trade checked against the person's trading rules.
// Signed in with the app's own access token, not a cookie.
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { z } from "zod";
import { checkTradeRules } from "@/lib/constitution/check-trade";

export const dynamic = "force-dynamic";

const input = z.object({ trade_id: z.string().uuid() });

export async function POST(req: Request) {
  const token = /^Bearer (\S+)$/.exec(req.headers.get("authorization") ?? "")?.[1];
  if (!token) return new NextResponse(null, { status: 401 });
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: { user } } = await sb.auth.getUser(token);
  if (!user) return new NextResponse(null, { status: 401 });

  const parsed = input.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new NextResponse(null, { status: 400 });
  await checkTradeRules(sb, parsed.data.trade_id, user.id);
  return new NextResponse(null, { status: 204 });
}
