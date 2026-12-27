// Records that the signed-in person is using the website, from which device.
// Written with the service role because user_activity takes no direct writes.
import { NextResponse } from "next/server";
import { callerIp } from "@/lib/abuse";
import { describeDevice } from "@/lib/activity";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseServer } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return new NextResponse(null, { status: 401 });

  const homeScreen = new URL(req.url).searchParams.get("home") === "1";
  const { error } = await supabaseAdmin().rpc("record_user_activity", {
    p_user_id: user.id,
    p_device: describeDevice(req.headers.get("user-agent"), homeScreen),
    p_ip: await callerIp(),
    p_country: req.headers.get("x-vercel-ip-country"),
  });
  if (error) console.error("record_user_activity failed:", error.message);
  return new NextResponse(null, { status: 204 });
}
