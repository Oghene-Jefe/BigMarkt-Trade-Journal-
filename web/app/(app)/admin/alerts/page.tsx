import { requireAdmin } from "@/lib/admin";
import { recentChats, telegramReady } from "@/lib/telegram";
import TestAlertButton from "./TestAlertButton";

export const dynamic = "force-dynamic";

export default async function AdminAlertsPage() {
  await requireAdmin();
  const ready = telegramReady();
  const hasToken = !!process.env.TELEGRAM_BOT_TOKEN;
  const chats = hasToken ? await recentChats() : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-white">Telegram alerts</h1>
        <p className="mt-1 text-sm text-muted">
          Sent to the admin chat for support messages, sign-ups, people adding trades, disputes and deleted accounts, with a
          summary each morning.
        </p>
      </div>

      {ready ? <TestAlertButton /> : null}

      {hasToken ? (
        <div className="space-y-3 rounded-lg border border-white/10 bg-panel p-4 text-sm text-white">
          <p>
            {ready ? "To send alerts to a different chat or a team group" : "The token is saved. Now choose where alerts go"}: send
            the bot a message, or add it to the group and send /start@ followed by its username there. Then refresh this page.
          </p>
          {chats.length > 0 ? (
            <ul className="space-y-1">
              {chats.map((c) => (
                <li key={c.id}>
                  {c.name}: <code className="text-gold">{c.id}</code>
                  {c.id === process.env.TELEGRAM_CHAT_ID ? <span className="text-muted"> (alerts go here)</span> : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted">No messages to the bot in the last day.</p>
          )}
          <p className="text-muted">Save the number, with its minus sign if it has one, as TELEGRAM_CHAT_ID in Vercel, then redeploy.</p>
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
