// Announcement emails through Resend, which also sends the login emails. Its
// daily limit is shared, so announcements stop early enough that people can
// still sign up and reset passwords.
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { announcementEmail } from "@/lib/announcement-email";

export const emailReady = () => !!process.env.RESEND_API_KEY;
export const emailDailyLimit = () => Number(process.env.ANNOUNCEMENT_EMAIL_DAILY_LIMIT) || 80;

const FROM = "BigMarkt <noreply@bigmarkt.co>";
const BATCH = 100; // Resend's most per call
const SITE = "https://journal.bigmarkt.co";

type Recipient = { email: string; token: string };

export async function emailAnnouncement(
  db: SupabaseClient,
  message: { title: string; body: string; link?: string },
  sentBy: string,
  userIds?: string[],
): Promise<{ sent: number; error: string | null }> {
  if (!emailReady()) return { sent: 0, error: "Email isn't set up yet." };

  const people: Recipient[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.rpc("announcement_recipients", { p_user_ids: userIds ?? null }).range(from, from + 999);
    if (error) {
      console.error("announcement_recipients failed:", error.message);
      return { sent: 0, error: "Couldn't work out who to email." };
    }
    people.push(...((data ?? []) as Recipient[]));
    if ((data ?? []).length < 1000) break;
  }
  if (people.length === 0) return { sent: 0, error: "Nobody chosen can get emails (unconfirmed or unsubscribed)." };

  const { data: past, error: pastError } = await db
    .from("announcement_emails")
    .select("recipients")
    .gte("created_at", new Date(Date.now() - 86_400_000).toISOString());
  if (pastError) return { sent: 0, error: "Couldn't check today's email limit." };
  const left = emailDailyLimit() - (past ?? []).reduce((n, r) => n + r.recipients, 0);
  if (people.length > left) {
    return { sent: 0, error: `That's ${people.length} emails and ${Math.max(0, left)} are left for today, so none were sent.` };
  }

  // Counted before sending, so a crash can't let a repeat go over the limit.
  const { error: logError } = await db
    .from("announcement_emails")
    .insert({ sent_by: sentBy, title: message.title, recipients: people.length });
  if (logError) return { sent: 0, error: "Couldn't record the email." };

  let sent = 0;
  for (let i = 0; i < people.length; i += BATCH) {
    const batch = people.slice(i, i + BATCH);
    try {
      const res = await fetch("https://api.resend.com/emails/batch", {
        method: "POST",
        headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
        body: JSON.stringify(
          batch.map((p) => {
            const unsubscribe = `${SITE}/api/email/unsubscribe?t=${p.token}`;
            return {
              from: FROM,
              to: [p.email],
              ...announcementEmail(message, unsubscribe),
              headers: { "List-Unsubscribe": `<${unsubscribe}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
            };
          }),
        ),
        signal: AbortSignal.timeout(20_000),
      });
      if (!res.ok) throw new Error(`${res.status} ${(await res.text()).slice(0, 200)}`);
      sent += batch.length;
    } catch (e) {
      console.error("resend failed:", e instanceof Error ? e.message : e);
      return { sent, error: "The email service refused the emails." };
    }
  }
  return { sent, error: null };
}
