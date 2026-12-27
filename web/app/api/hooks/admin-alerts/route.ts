// Pinged by the database when an admin alert is queued (migration 0088). Open
// on purpose: it takes no input and only sends what is already waiting, once.
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { sendWaitingAlerts } from "@/lib/telegram";

export const dynamic = "force-dynamic";

export async function POST() {
  await sendWaitingAlerts(supabaseAdmin());
  return new NextResponse(null, { status: 204 });
}
