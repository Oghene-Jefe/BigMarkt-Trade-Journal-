// Pops up a support reply on the person's phone. Called by the admin inbox and
// the support desk after a reply is saved. The in-app notification is separate,
// from a database trigger (migration 0086).
import { NextResponse } from "next/server";
import { z } from "zod";
import { sendPush } from "@/lib/push";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseServer } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const input = z.object({ message_id: z.string().uuid() });
const FRESH_MS = 2 * 60_000; // so an old reply can't be sent again

export async function POST(req: Request) {
  const { data: { user } } = await (await supabaseServer()).auth.getUser();
  if (!user) return new NextResponse(null, { status: 401 });
  const parsed = input.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new NextResponse(null, { status: 400 });

  // Only support staff can save a message as 'admin' (row level security), so
  // finding the caller's own one is the permission check.
  const db = supabaseAdmin();
  const { data: message } = await db
    .from("support_messages")
    .select("body, conversation_id")
    .eq("id", parsed.data.message_id)
    .eq("sender_id", user.id)
    .eq("sender_role", "admin")
    .gte("created_at", new Date(Date.now() - FRESH_MS).toISOString())
    .maybeSingle();
  if (!message) return new NextResponse(null, { status: 404 });

  const { data: conversation } = await db
    .from("support_conversations")
    .select("user_id")
    .eq("id", message.conversation_id)
    .maybeSingle();
  if (conversation) {
    await sendPush(db, { title: "BigMarkt support replied", body: message.body.replace(/\s+/g, " ").slice(0, 140) }, [
      conversation.user_id,
    ]);
  }
  return new NextResponse(null, { status: 204 });
}
