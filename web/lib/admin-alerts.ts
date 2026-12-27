export type Alert = {
  id: number;
  kind: "support" | "signup" | "trade" | "dispute" | "account_deleted";
  ref_id: string | null;
  username: string | null;
  display_name: string | null;
};

const SITE = "https://journal.bigmarkt.co";

export function alertLine(a: Alert): string {
  // Only the username, and no IDs in links: a whole team can read these. No @
  // either, as Telegram would link it to an unrelated Telegram account.
  const who = a.username ?? "someone with no username yet";
  switch (a.kind) {
    case "support":
      return `💬 Support message from ${who}\n${SITE}/admin/support`;
    case "signup":
      return `👋 New sign-up: ${who}\n${SITE}/admin/users?sort=newest`;
    case "trade":
      return `📈 Trades being added by ${who}\n${SITE}/admin/trades`;
    case "dispute":
      return `⚠️ Dispute opened by ${who}\n${SITE}/admin/disputes`;
    case "account_deleted":
      return "🗑️ Someone deleted their account";
  }
}

export function summaryText(day: string, s: { active: number; signups: number; trades: number; openSupport: number }): string {
  return [
    `📊 BigMarkt on ${day}`,
    `Active people: ${s.active}`,
    `New sign-ups: ${s.signups}`,
    `Trades added: ${s.trades}`,
    `Open support chats: ${s.openSupport}`,
    `${SITE}/admin`,
  ].join("\n");
}
