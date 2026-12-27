import Link from "next/link";
import type { Route } from "next";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { ACTIVITY_KEEP_DAYS, countryName, timeAgo } from "@/lib/activity";
import { supabaseServer } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type Day = {
  day: string;
  device: string;
  ip: string | null;
  country: string | null;
  first_seen: string;
  last_seen: string;
};

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const time = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
const date = (d: string) =>
  new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

export default async function AdminUserActivityPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const sb = await supabaseServer();
  const [profileRes, latestRes, daysRes] = await Promise.all([
    sb.from("profiles").select("display_name, username, email, created_at").eq("id", id).maybeSingle(),
    sb.rpc("admin_user_activity", { p_user_ids: [id] }),
    sb.rpc("admin_user_activity_days", { p_user_id: id }),
  ]);
  const profile = profileRes.data;
  if (!profile) notFound();
  const failed = latestRes.error ?? daysRes.error;
  if (failed) console.error("admin activity failed:", failed.message);
  const latest = (latestRes.data as { last_login: string | null; last_active: string | null }[] | null)?.[0];
  const days = (daysRes.data ?? []) as Day[];

  return (
    <div className="space-y-6">
      <div>
        <Link href={"/admin/users" as Route} className="text-xs text-muted hover:text-white">
          ← Users
        </Link>
        <h1 className="mt-2 text-xl font-semibold text-white">
          {profile.display_name || profile.username || "Setup not finished"}
        </h1>
        <p className="text-xs text-muted">{profile.email}</p>
      </div>

      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-lg border border-white/10 bg-panel p-4">
          <dt className="text-xs text-muted">Last login</dt>
          <dd className="mt-1 text-white">{timeAgo(latest?.last_login ?? null)}</dd>
        </div>
        <div className="rounded-lg border border-white/10 bg-panel p-4">
          <dt className="text-xs text-muted">Last active</dt>
          <dd className="mt-1 text-white">{timeAgo(latest?.last_active ?? null)}</dd>
        </div>
      </dl>

      {failed ? (
        <p className="text-sm text-loss">Couldn&apos;t load activity.</p>
      ) : days.length === 0 ? (
        <p className="text-sm text-muted">No activity recorded yet.</p>
      ) : (
        <ul className="divide-y divide-white/5 rounded-lg border border-white/10 bg-panel">
          {days.map((d) => (
            <li key={`${d.day}-${d.device}`} className="flex flex-wrap justify-between gap-x-4 gap-y-1 px-4 py-3 text-sm">
              <div>
                <p className="text-white">{date(d.day)}</p>
                <p className="text-xs text-muted">{d.device}</p>
              </div>
              <div className="text-right">
                <p className="tabular-nums text-white">
                  {time(d.first_seen) === time(d.last_seen) ? time(d.last_seen) : `${time(d.first_seen)} to ${time(d.last_seen)}`}
                </p>
                <p className="break-all text-xs text-muted">
                  {[countryName(d.country), d.ip].filter(Boolean).join(" · ") || "Location unknown"}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-muted">
        First and last visit each day, in UTC. Deleted after {ACTIVITY_KEEP_DAYS} days. The country comes from the
        IP address, so it can be wrong, for example with a VPN.
      </p>
    </div>
  );
}
