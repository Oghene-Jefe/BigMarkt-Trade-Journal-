import { requireAdmin } from "@/lib/admin";
import { recentChats, telegramReady } from "@/lib/telegram";
import TestAlertButton from "./TestAlertButton";

export const dynamic = "force-dynamic";

export default async function AdminAlertsPage() {
  await requireAdmin();
  const ready = telegramReady();
  const hasToken = !!process.env.TELEGRAM_BOT_TOKEN;
  const chats = hasToken && !ready ? await recentChats() : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-white">Telegram alerts</h1>
        <p className="mt-1 text-sm text-muted">
          Sent to the admin chat for support messages, sign-ups, people adding trades, disputes and deleted accounts, with a
          summary each morning.
        </p>
      </div>

      {ready ? (
        <TestAlertButton />
      ) : hasToken ? (
        <div className="space-y-3 rounded-lg border border-white/10 bg-panel p-4 text-sm text-white">
          <p>The bot is connected. Now choose where it writes: send it any message, or add it to your admin group, then refresh this page.</p>
          {chats.length > 0 ? (
            <ul className="space-y-1">
              {chats.map((c) => (
                <li key={c.id}>
                  {c.name}: <code className="text-gold">{c.id}</code>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted">No messages to the bot yet.</p>
          )}
          <p className="text-muted">Save the number as TELEGRAM_CHAT_ID in Vercel, then redeploy.</p>
        </div>
      ) : (
        <p className="rounded-lg border border-white/10 bg-panel p-4 text-sm text-white">
          Not set up yet. In Telegram, message @BotFather, send /newbot and follow the steps. Save the token it gives you as
          TELEGRAM_BOT_TOKEN in Vercel, then redeploy.
        </p>
      )}
    </div>
  );
}
