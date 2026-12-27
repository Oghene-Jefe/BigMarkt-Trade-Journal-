export type Alert = {
  id: number;
  kind: "support" | "signup" | "trade" | "dispute" | "account_deleted";
  ref_id: string | null;
  username: string | null;
  display_name: string | null;
};

const SITE = "https://journal.bigmarkt.co";

export function alertLine(a: Alert): string {
  const name = a.display_name && !a.display_name.includes("@") ? a.display_name : null;
  const who = a.username ? (name ? `${name} (@${a.username})` : `@${a.username}`) : (name ?? "Someone new");
  switch (a.kind) {
    case "support":
      return `💬 Support message from ${who}\n${SITE}/admin/support/${a.ref_id}`;
    case "signup":
      return `👋 New sign-up: ${who}\n${SITE}/admin/users?sort=newest`;
    case "trade":
      return `📈 ${who} is adding trades\n${SITE}/admin/trades`;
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
