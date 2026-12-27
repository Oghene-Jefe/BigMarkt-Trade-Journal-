// Telegram alerts for admins. The queue is filled by database triggers, see
// migration 0088. Messages carry a username and a link, never what someone wrote,
// their email or their results, because Telegram is an outside service.
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { alertLine, type Alert } from "@/lib/admin-alerts";

export const telegramReady = () => !!process.env.TELEGRAM_BOT_TOKEN && !!process.env.TELEGRAM_CHAT_ID;

async function call(method: string, body: object): Promise<{ ok: boolean; result?: unknown; description?: string }> {
  try {
    const res = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    return await res.json();
  } catch {
    // The error text would contain the URL, and so the bot token.
    return { ok: false, description: "Telegram didn't answer." };
  }
}

export async function sendTelegram(text: string): Promise<{ ok: boolean; description?: string }> {
  const r = await call("sendMessage", {
    chat_id: process.env.TELEGRAM_CHAT_ID,
    text: text.slice(0, 4000),
    link_preview_options: { is_disabled: true },
  });
  if (!r.ok) console.error("telegram send failed:", r.description);
  return r;
}

// Chats that messaged the bot in the last day, to find the chat ID at setup.
export async function recentChats(): Promise<{ id: string; name: string }[]> {
  type Chat = { id: number; title?: string; first_name?: string; username?: string };
  type Update = { message?: { chat: Chat }; my_chat_member?: { chat: Chat } };
  const r = await call("getUpdates", { limit: 100 });
  const chats = new Map<string, string>();
  for (const u of (Array.isArray(r.result) ? r.result : []) as Update[]) {
    const c = u.message?.chat ?? u.my_chat_member?.chat;
    if (c) chats.set(String(c.id), c.title ?? c.first_name ?? c.username ?? "Chat");
  }
  return [...chats].map(([id, name]) => ({ id, name }));
}

// Sends whatever is waiting. Unsent alerts stay queued and are tried again.
export async function sendWaitingAlerts(db: SupabaseClient): Promise<number> {
  if (!telegramReady()) return 0;
  let sent = 0;
  for (let i = 0; i < 5; i++) {
    const { data, error } = await db.rpc("claim_admin_alerts");
    if (error) console.error("claim_admin_alerts failed:", error.message);
    const alerts = (data ?? []) as Alert[];
    if (alerts.length === 0) break;
    if (!(await sendTelegram(alerts.map(alertLine).join("\n\n"))).ok) break;
    await db.from("admin_alerts").update({ sent_at: new Date().toISOString() }).in("id", alerts.map((a) => a.id));
    sent += alerts.length;
  }
  return sent;
}
