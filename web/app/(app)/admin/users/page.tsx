import Link from "next/link";
import type { Route } from "next";
import { supabaseServer } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/admin";
import { fmtMoney } from "@/lib/format";
import { countryName, lastSeen, sortBySeen, timeAgo } from "@/lib/activity";
import { userSearchFilter } from "@/lib/user-search";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 50;
const COLUMNS = "md:grid-cols-[minmax(0,2.4fr)_minmax(0,1fr)_minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)]";
// Visits and logins aren't columns on profiles, so that order is worked out here
// from the newest 1000 matches. Past that many people, sort in the database.
const SORT_LIMIT = 1000;

type ProfileRow = {
  id: string;
  email: string | null;
  username: string | null;
  display_name: string | null;
  created_at: string | null;
  is_banned: boolean | null;
  plan: string | null;
  plan_status: string | null;
};

type Activity = {
  user_id: string;
  last_login: string | null;
  last_active: string | null;
  device: string | null;
  ip: string | null;
  country: string | null;
};

type Sort = "active" | "newest";

type Filter = "all" | "banned" | "verified";

function parseFilter(v: string | string[] | undefined): Filter {
  const s = Array.isArray(v) ? v[0] : v;
  if (s === "banned" || s === "verified") return s;
  return "all";
}

function fmtDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{
    search?: string | string[];
    filter?: string | string[];
    page?: string | string[];
    sort?: string | string[];
  }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const search = (Array.isArray(sp.search) ? sp.search[0] : sp.search) ?? "";
  const filter = parseFilter(sp.filter);
  const sort: Sort = (Array.isArray(sp.sort) ? sp.sort[0] : sp.sort) === "newest" ? "newest" : "active";
  const pageNum = Math.max(
    1,
    parseInt(String(Array.isArray(sp.page) ? sp.page[0] : sp.page ?? "1"), 10) || 1,
  );

  const sb = await supabaseServer();
  let q = sb
    .from("profiles")
    .select(
      "id, email, username, display_name, created_at, is_banned, plan, plan_status",
      { count: "exact" },
    )
    .order("created_at", { ascending: false });

  if (filter === "banned") q = q.eq("is_banned", true);
  if (filter === "verified") q = q.not("username", "is", null);
  if (search) {
    // Audit H-17: previously the `term` only stripped `%` and `_` (LIKE
    // wildcards) but left commas, parens, and dots intact. Those are
    // PostgREST filter syntax — a comma in the search box (e.g. via a
    // crafted phishing link aimed at an admin: `?search=foo,is_banned.eq.false`)
    // injects an extra filter clause into the .or() string.
    //
    // Strip every PostgREST syntax character. Also bail out if the
    // remaining term is empty — an all-stripped input shouldn't run an
    // unconditional wildcard search.
    const matching = userSearchFilter(search);
    if (matching) q = q.or(matching);
  }

  const from = (pageNum - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;
  const { data, count } = await (sort === "active" ? q.range(0, SORT_LIMIT - 1) : q.range(from, to));

  const found = (data ?? []) as ProfileRow[];
  const total = count ?? 0;
  const totalPages = Math.max(1, Math.ceil((sort === "active" ? found.length : total) / PAGE_SIZE));

  const activityMap = new Map<string, Activity>();
  if (found.length > 0) {
    const activity = await sb.rpc("admin_user_activity", { p_user_ids: found.map((u) => u.id) });
    // The rest of the page still works without it, newest first.
    if (activity.error) console.error("admin_user_activity failed:", activity.error.message);
    for (const a of (activity.data ?? []) as Activity[]) activityMap.set(a.user_id, a);
  }
  const users = sort === "active" ? sortBySeen(found, activityMap).slice(from, to + 1) : found;

  const href = (o: { filter?: Filter; sort?: Sort; page?: number }) => {
    const p = new URLSearchParams({ filter: o.filter ?? filter, sort: o.sort ?? sort });
    if (o.page) p.set("page", String(o.page));
    if (search) p.set("search", search);
    return `/admin/users?${p}` as Route;
  };

  // Trade counts and P&L, leaving out orders that never opened. Read in pages,
  // as the database returns at most 1000 rows at a time.
  const ids = users.map((u) => u.id);
  const tradeCountMap = new Map<string, number>();
  const tradePnlMap = new Map<string, number>();
  for (let at = 0; ids.length > 0; at += 1000) {
    const { data: tradeRows } = await sb
      .from("trades")
      .select("user_id, pnl")
      .in("user_id", ids)
      .neq("status", "cancelled")
      .order("id")
      .range(at, at + 999);
    for (const r of (tradeRows ?? []) as { user_id: string; pnl: number | null }[]) {
      tradeCountMap.set(r.user_id, (tradeCountMap.get(r.user_id) ?? 0) + 1);
      tradePnlMap.set(r.user_id, (tradePnlMap.get(r.user_id) ?? 0) + (r.pnl ?? 0));
    }
    if ((tradeRows ?? []).length < 1000) break;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-white">
          Users
        </h1>
        <p className="text-xs text-muted">
          {total} users · page {pageNum} of {totalPages}
        </p>
      </div>

      <form method="get" className="flex flex-wrap items-end gap-3">
        <input type="hidden" name="filter" value={filter} />
        <input type="hidden" name="sort" value={sort} />
        <label className="flex flex-col gap-1 text-xs text-muted">
          Search
          <input
            type="text"
            name="search"
            defaultValue={search}
            placeholder="username, name, or email"
            className="rounded-md border border-white/10 bg-bg px-3 py-1.5 text-sm text-white outline-none focus:border-gold/40"
          />
        </label>
        <button
          type="submit"
          className="rounded-md border border-gold bg-bg px-4 py-1.5 text-xs font-medium text-gold hover:bg-gold hover:text-black"
        >
          Search
        </button>
      </form>

      <div className="flex flex-wrap gap-2">
        {(["all", "verified", "banned"] as Filter[]).map((f) => (
          <Link
            key={f}
            href={href({ filter: f })}
            className={`rounded-md px-3 py-1.5 text-xs font-medium ${
              filter === f
                ? "bg-gold text-black"
                : "border border-white/10 bg-panel text-muted hover:text-white"
            }`}
          >
            {{ all: "All", verified: "Finished setup", banned: "Banned" }[f]}
          </Link>
        ))}
      </div>

      <div className="flex items-center gap-2 text-xs">
        <span className="text-muted">Sort by</span>
        {([["active", "Recently active"], ["newest", "Newest accounts"]] as [Sort, string][]).map(([s, label]) => (
          <Link
            key={s}
            href={href({ sort: s })}
            aria-current={sort === s ? "true" : undefined}
            className={`rounded-md border px-3 py-1.5 font-medium ${
              sort === s ? "border-gold text-gold" : "border-white/10 text-muted hover:text-white"
            }`}
          >
            {label}
          </Link>
        ))}
      </div>

      <div className="overflow-hidden rounded-lg border border-white/10 bg-panel">
        <div className={`hidden gap-x-4 bg-black/30 px-4 py-2 text-xs text-muted md:grid ${COLUMNS}`}>
          <span>Person</span>
          <span>Last seen</span>
          <span>Device</span>
          <span className="text-right">Trades</span>
          <span className="text-right">Joined</span>
        </div>
        {users.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted">No users match.</p>
        ) : (
          <ul className="divide-y divide-white/5">
            {users.map((u) => {
              const name = u.username || u.display_name;
              const seen = activityMap.get(u.id);
              const isPro = u.plan === "pro" && (u.plan_status === "active" || u.plan_status === "comp");
              const trades = tradeCountMap.get(u.id) ?? 0;
              const pnl = tradePnlMap.get(u.id) ?? 0;
              return (
                <li key={u.id}>
                  <Link
                    href={`/admin/users/${u.id}` as Route}
                    className={`grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-2 px-4 py-3 text-sm hover:bg-white/5 md:items-center ${COLUMNS}`}
                  >
                    <div className="min-w-0">
                      <p className="flex items-center gap-2">
                        <span className={`truncate font-medium ${name ? "text-white" : "text-muted"}`}>
                          {name ?? "Setup not finished"}
                        </span>
                        {isPro ? <Tag className="border-gold/40 text-gold">Pro</Tag> : null}
                        {u.is_banned ? <Tag className="border-loss/40 text-loss">Banned</Tag> : null}
                      </p>
                      <p className="truncate text-xs text-muted">{u.email ?? "No email"}</p>
                    </div>
                    <p className="whitespace-nowrap text-right text-white md:text-left">{lastSeen(seen) ? timeAgo(lastSeen(seen)) : "Never"}</p>
                    <div className="min-w-0 text-xs">
                      {seen?.device ? (
                        <>
                          <p className="truncate text-white">{seen.device}</p>
                          <p className="truncate text-muted">{countryName(seen.country) ?? "Location unknown"}</p>
                        </>
                      ) : (
                        <p className="text-muted">Device not recorded yet</p>
                      )}
                    </div>
                    <div className="text-right text-xs tabular-nums md:text-sm">
                      {trades > 0 ? (
                        <>
                          <p className="text-white">
                            {trades}
                            <span className="md:hidden">{trades === 1 ? " trade" : " trades"}</span>
                          </p>
                          <p className={`text-xs ${pnl > 0 ? "text-win" : pnl < 0 ? "text-loss" : "text-muted"}`}>{fmtMoney(pnl)}</p>
                        </>
                      ) : (
                        <p className="text-xs text-muted">No trades</p>
                      )}
                    </div>
                    <p className="hidden whitespace-nowrap text-right text-xs text-muted md:block">{fmtDate(u.created_at)}</p>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="flex items-center justify-between text-xs text-muted">
        <Link
          href={href({ page: Math.max(1, pageNum - 1) })}
          className={`rounded border border-white/10 px-3 py-1 ${pageNum <= 1 ? "pointer-events-none opacity-40" : "hover:bg-white/5"}`}
        >
          ← Prev
        </Link>
        <span>
          Page {pageNum} / {totalPages}
        </span>
        <Link
          href={href({ page: Math.min(totalPages, pageNum + 1) })}
          className={`rounded border border-white/10 px-3 py-1 ${pageNum >= totalPages ? "pointer-events-none opacity-40" : "hover:bg-white/5"}`}
        >
          Next →
        </Link>
      </div>
    </div>
  );
}

function Tag({ className, children }: { className: string; children: React.ReactNode }) {
  return <span className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] ${className}`}>{children}</span>;
}
