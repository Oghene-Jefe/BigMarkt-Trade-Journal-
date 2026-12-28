import Link from "next/link";
import type { Route } from "next";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { ACTIVITY_KEEP_DAYS, countryName, timeAgo } from "@/lib/activity";
import { supabaseServer } from "@/lib/supabase/server";
import { banUserAction, grantProAction, revokeProAction, unbanUserAction } from "../../actions";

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
    sb.from("profiles").select("display_name, username, email, created_at, is_banned, banned_reason, plan, plan_status").eq("id", id).maybeSingle(),
    sb.rpc("admin_user_activity", { p_user_ids: [id] }),
    sb.rpc("admin_user_activity_days", { p_user_id: id }),
  ]);
  const profile = profileRes.data;
  if (!profile) notFound();
  const failed = latestRes.error ?? daysRes.error;
  if (failed) console.error("admin activity failed:", failed.message);
  const latest = (latestRes.data as { last_login: string | null; last_active: string | null }[] | null)?.[0];
  const isPro = profile.plan === "pro" && (profile.plan_status === "active" || profile.plan_status === "comp");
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
        <p className="break-all text-sm text-muted">
          {[profile.username ? `@${profile.username}` : null, profile.email].filter(Boolean).join(" · ")}
        </p>
        <p className="mt-1 text-xs text-muted">
          {[
            profile.created_at
              ? `Joined ${new Date(profile.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`
              : null,
            isPro ? "Pro" : "Free plan",
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        {profile.is_banned ? (
          <p className="mt-2 text-sm text-loss">Banned{profile.banned_reason ? `: ${profile.banned_reason}` : ""}</p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-start gap-2 text-sm">
        <Link href={`/admin/trades?user=${id}` as Route} className="rounded-md border border-white/20 px-3 py-2 text-white hover:bg-white/5">
          See trades
        </Link>
        <form action={isPro ? revokeProAction : grantProAction}>
          <input type="hidden" name="id" value={id} />
          <button type="submit" className="rounded-md border border-gold/40 px-3 py-2 text-gold hover:bg-white/5">
            {isPro ? "Remove Pro" : "Give Pro"}
          </button>
        </form>
        {profile.is_banned ? (
          <form action={unbanUserAction}>
            <input type="hidden" name="id" value={id} />
            <button type="submit" className="rounded-md border border-white/20 px-3 py-2 text-white hover:bg-white/5">
              Remove ban
            </button>
          </form>
        ) : (
          <details>
            <summary className="cursor-pointer list-none rounded-md border border-loss/40 px-3 py-2 text-loss hover:bg-white/5">
              Ban…
            </summary>
            <form action={banUserAction} className="mt-2 flex flex-wrap items-end gap-2">
              <input type="hidden" name="id" value={id} />
              <label className="flex flex-col gap-1 text-xs text-muted">
                Reason
                <input
                  name="reason"
                  maxLength={500}
                  defaultValue="Banned by admin"
                  className="rounded-md border border-white/10 bg-bg px-3 py-2 text-sm text-white outline-none focus:border-gold/40"
                />
              </label>
              <button type="submit" className="rounded-md border border-loss px-3 py-2 text-loss hover:bg-loss hover:text-black">
                Ban this person
              </button>
            </form>
          </details>
        )}
      </div>

      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-lg border border-white/10 bg-panel p-4">
          <dt className="text-xs text-muted">Last login</dt>
          <dd className="mt-1 text-white">{timeAgo(latest?.last_login ?? null)}</dd>
        </div>
        <div className="rounded-lg border border-white/10 bg-panel p-4">
          <dt className="text-xs text-muted">Last active</dt>
          <dd className="mt-1 text-white">{latest?.last_active ? timeAgo(latest.last_active) : "Not recorded yet"}</dd>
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
