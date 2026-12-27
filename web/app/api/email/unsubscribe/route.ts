// The unsubscribe link in announcement emails. Opening it only shows a button,
// because mail scanners open every link. Mail apps' own unsubscribe button
// posts straight here. No sign-in: the token names one person's preference.
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

function page(body: string, status = 200) {
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>BigMarkt emails</title></head><body style="background:#0A0A0A;color:#fff;font-family:Arial,sans-serif;text-align:center;padding:64px 24px">${body}</body></html>`,
    { status, headers: { "content-type": "text/html; charset=utf-8" } },
  );
}

const token = (req: Request) => z.string().uuid().safeParse(new URL(req.url).searchParams.get("t"));

export async function GET(req: Request) {
  if (!token(req).success) return page("<p>This link isn't valid.</p>", 400);
  return page(
    `<h1 style="font-size:20px">Stop BigMarkt announcement emails?</h1><p style="color:#aaa">You'll still get login and password emails.</p><form method="post"><button style="background:#D4AF37;color:#000;border:0;border-radius:6px;padding:12px 20px;font-weight:bold;font-size:15px">Unsubscribe</button></form>`,
  );
}

export async function POST(req: Request) {
  const t = token(req);
  if (!t.success) return page("<p>This link isn't valid.</p>", 400);
  const { error } = await supabaseAdmin()
    .from("email_preferences")
    .update({ announcements: false, updated_at: new Date().toISOString() })
    .eq("token", t.data);
  if (error) {
    console.error("unsubscribe failed:", error.message);
    return page("<p>Something went wrong. Please try again.</p>", 500);
  }
  return page(`<h1 style="font-size:20px">You're unsubscribed</h1><p style="color:#aaa">You won't get announcement emails from BigMarkt.</p>`);
}
