// Admin announcements: one notifications row per person. `db` must be the
// service-role client, because the table deliberately has no INSERT policy, so
// callers check isAdmin() first.
import type { SupabaseClient } from "@supabase/supabase-js";

const PAGE = 500; // under PostgREST's 1000-row cap, which would silently drop people

// The table has no link column, so a link travels as the body's last line.
export function announcementBody(body: string, link?: string): string {
  return link ? `${body}\n${link}` : body;
}

export function splitAnnouncementLink(body: string): { text: string; link: string | null } {
  const m = /^([\s\S]*)\n(https:\/\/\S+)$/i.exec(body);
  return m ? { text: m[1], link: m[2] } : { text: body, link: null };
}

export type BroadcastResult = { sent: number; error: { message: string } | null };

export async function sendAnnouncement(
  db: SupabaseClient,
  message: { title: string; body: string },
  onlyUserIds?: string[],
): Promise<BroadcastResult> {
  const row = (user_id: string) => ({ user_id, type: "announcement", ...message, read: false });

  if (onlyUserIds) {
    // Never fall through to everyone when nobody was chosen.
    if (onlyUserIds.length === 0) return { sent: 0, error: { message: "nobody chosen" } };
    const { error } = await db.from("notifications").insert(onlyUserIds.map(row));
    return { sent: error ? 0 : onlyUserIds.length, error };
  }

  // Read everyone before sending, so a failed read sends to nobody.
  const ids: string[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db.from("profiles").select("id").order("id").range(from, from + PAGE - 1);
    if (error) return { sent: 0, error };
    ids.push(...(data ?? []).map((p: { id: string }) => p.id));
    if ((data ?? []).length < PAGE) break;
  }

  let sent = 0;
  for (let i = 0; i < ids.length; i += PAGE) {
    const batch = ids.slice(i, i + PAGE);
    const { error } = await db.from("notifications").insert(batch.map(row));
    if (error) return { sent, error };
    sent += batch.length;
  }
  return { sent, error: null };
}
