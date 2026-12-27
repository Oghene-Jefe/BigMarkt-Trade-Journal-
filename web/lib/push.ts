// Pop-up notifications for browsers and home screen icons. The Android app
// isn't covered: that needs Firebase.
import "server-only";
import webpush, { WebPushError } from "web-push";
import type { SupabaseClient } from "@supabase/supabase-js";

export const pushPublicKey = () => (process.env.VAPID_PRIVATE_KEY && process.env.VAPID_PUBLIC_KEY) || null;

type Sub = { endpoint: string; p256dh: string; auth: string };

// Returns how many devices accepted it.
export async function sendPush(db: SupabaseClient, message: { title: string; body: string }, userIds?: string[]): Promise<number> {
  const publicKey = pushPublicKey();
  if (!publicKey) return 0;
  const options = {
    vapidDetails: { subject: "mailto:support@bigmarkt.co", publicKey, privateKey: process.env.VAPID_PRIVATE_KEY! },
    TTL: 86_400,
    timeout: 8000,
  };
  const payload = JSON.stringify({ title: message.title, body: message.body.slice(0, 300) });

  const subs: Sub[] = [];
  for (let from = 0; ; from += 500) {
    let q = db.from("push_subscriptions").select("endpoint, p256dh, auth").order("endpoint").range(from, from + 499);
    if (userIds) q = q.in("user_id", userIds);
    const { data, error } = await q;
    if (error) {
      console.error("push_subscriptions failed:", error.message);
      break;
    }
    subs.push(...((data ?? []) as Sub[]));
    if ((data ?? []).length < 500) break;
  }

  let sent = 0;
  const gone: string[] = [];
  for (let i = 0; i < subs.length; i += 50) {
    await Promise.all(
      subs.slice(i, i + 50).map(async (s) => {
        try {
          await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, options);
          sent++;
        } catch (e) {
          const code = e instanceof WebPushError ? e.statusCode : 0;
          if (code === 404 || code === 410) gone.push(s.endpoint); // turned off or uninstalled
          else console.error("push failed:", code, new URL(s.endpoint).hostname);
        }
      }),
    );
  }
  for (let i = 0; i < gone.length; i += 20) {
    await db.from("push_subscriptions").delete().in("endpoint", gone.slice(i, i + 20));
  }
  return sent;
}
