// Turns pop-up notifications on or off for this browser.
import { NextResponse } from "next/server";
import { z } from "zod";
import { isPushEndpoint } from "@/lib/push-endpoint";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseServer } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const MAX_DEVICES = 10;
const endpoint = z.string().max(1000).refine(isPushEndpoint);
const subscription = z.object({
  endpoint,
  keys: z.object({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(100) }),
});

async function currentUserId() {
  const { data: { user } } = await (await supabaseServer()).auth.getUser();
  return user?.id ?? null;
}

export async function POST(req: Request) {
  const userId = await currentUserId();
  if (!userId) return new NextResponse(null, { status: 401 });
  const parsed = subscription.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new NextResponse(null, { status: 400 });

  const db = supabaseAdmin();
  // Keyed by browser, so a shared phone follows whoever turned it on last.
  const { error } = await db.from("push_subscriptions").upsert({
    endpoint: parsed.data.endpoint,
    user_id: userId,
    ...parsed.data.keys,
    created_at: new Date().toISOString(),
  });
  if (error) {
    console.error("push subscribe failed:", error.message);
    return new NextResponse(null, { status: 500 });
  }
  const { data: old } = await db
    .from("push_subscriptions")
    .select("endpoint")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .range(MAX_DEVICES, MAX_DEVICES + 50);
  if (old?.length) await db.from("push_subscriptions").delete().in("endpoint", old.map((o) => o.endpoint));
  return new NextResponse(null, { status: 204 });
}

export async function DELETE(req: Request) {
  const userId = await currentUserId();
  if (!userId) return new NextResponse(null, { status: 401 });
  const parsed = z.object({ endpoint }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new NextResponse(null, { status: 400 });
  await supabaseAdmin().from("push_subscriptions").delete().eq("endpoint", parsed.data.endpoint).eq("user_id", userId);
  return new NextResponse(null, { status: 204 });
}
