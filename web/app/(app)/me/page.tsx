import Link from "next/link";
import type { Route } from "next";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import {
  Bell,
  BookOpen,
  Building2,
  Calculator,
  ChevronRight,
  Eye,
  Flame,
  Globe,
  Headset,
  LogOut,
  Pencil,
  Plug,
  ScrollText,
  Smartphone,
  Shield,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { requireUser } from "@/lib/auth/require-user";
import { supabaseServer } from "@/lib/supabase/server";
import { signAvatar } from "@/lib/storage";
import { isAdmin } from "@/lib/admin";
import { isSupportAgent } from "@/lib/support-agent";
import { Avatar, PageHeader } from "@/components/ui";
import ThemeToggle from "@/components/ThemeToggle";
import { logoutAction } from "../../(auth)/actions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Me" };

const VISIBILITY_LABEL: Record<string, string> = {
  private: "Private profile",
  community: "Community profile",
  public: "Public profile",
};

const ADMIN_LINKS: { href: string; label: string }[] = [
  { href: "/admin", label: "Admin dashboard" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/trades", label: "Trades" },
  { href: "/admin/disputes", label: "Disputes" },
  { href: "/admin/support", label: "Support" },
  { href: "/admin/leaderboard", label: "Leaderboard" },
  { href: "/admin/brokers", label: "Brokers" },
  { href: "/admin/broadcast", label: "Broadcast" },
];

// Everything that isn't Home, Journal or Markets, grouped like the mobile
// app's Me tab. Pages keep their own server-side gates; hiding the admin and
// support rows here is only tidiness.
export default async function MePage() {
  const user = await requireUser();
  const sb = await supabaseServer();
  const [{ data: profile }, { data: followCounts }, { count: accountCount }, admin, supportAgent] =
    await Promise.all([
      sb
        .from("profiles")
        .select("display_name, username, visibility, avatar_path")
        .eq("id", user.id)
        .maybeSingle(),
      sb.rpc("get_follow_counts", { profile_id: user.id }),
      sb
        .from("broker_accounts")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id),
      isAdmin(),
      isSupportAgent(),
    ]);

  const counts = (followCounts ?? {}) as { followers?: number; following?: number };
  const avatarUrl = profile?.avatar_path ? await signAvatar(profile.avatar_path) : null;
  const name = profile?.display_name ?? user.email?.split("@")[0] ?? "Trader";
  const isShared = profile?.visibility === "community" || profile?.visibility === "public";

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader title="Me" />

      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-lg border border-white/10 bg-panel p-4">
        <Avatar url={avatarUrl} name={name} size="card" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-white">{name}</p>
          <p className="truncate text-sm text-muted">
            {profile?.username ? `@${profile.username} · ` : ""}
            {VISIBILITY_LABEL[profile?.visibility ?? ""] ?? "Private profile"}
          </p>
          <p className="text-sm text-muted">
            <span className="text-white">{counts.followers ?? 0}</span> followers ·{" "}
            <span className="text-white">{counts.following ?? 0}</span> following
          </p>
        </div>
        {profile?.username && isShared ? (
          <Link href={`/@${profile.username}` as Route} className="w-full text-sm text-gold hover:underline sm:w-auto">
            View public page
          </Link>
        ) : null}
      </div>

      <Group title="Trading accounts">
        <Row
          href="/accounts"
          Icon={Wallet}
          label="My accounts"
          hint="Add or change your broker accounts"
          value={accountCount ? String(accountCount) : undefined}
        />
        <Row
          href="/ea-setup"
          Icon={Plug}
          label="Connect MT5"
          hint="Optional: record trades automatically. Needs a computer"
        />
        <Row href="/brokers" Icon={Building2} label="Supported brokers" hint="Check if yours works" />
      </Group>

      <Group title="Profile and privacy">
        <Row
          href="/profile"
          Icon={Pencil}
          label="Edit profile"
          hint="Name, username, who can see you, referrals"
        />
        <Row
          href="/settings"
          Icon={Eye}
          label="Automatic trade visibility"
          hint="Show or hide MT5 trades on your public page"
        />
        <Row href="/feed" Icon={Globe} label="Community" hint="Other traders and the leaderboard" />
        <Row
          href="/following"
          Icon={Users}
          label="Following"
          hint="Traders you follow"
          value={counts.following ? String(counts.following) : undefined}
        />
      </Group>

      <Group title="Tools">
        <Row href="/calculator" Icon={Calculator} label="Risk calculator" hint="Work out your lot size" />
        <Row
          href="/constitution"
          Icon={ScrollText}
          label="Trading rules"
          hint="Your Trading Constitution: get flagged when you break a rule"
        />
        <Row href="/challenges" Icon={Flame} label="Challenges" hint="Grow an account, pass a prop challenge, build a streak" />
      </Group>

      <Group title="App">
        <Row href="/notifications" Icon={Bell} label="Notifications" />
        <Row href="/download" Icon={Smartphone} label="Get the mobile app" hint="Use BigMarkt on your phone" />
        <Row href="/guide" Icon={BookOpen} label="Guide" hint="How everything works" />
        {supportAgent ? <Row href="/support-desk" Icon={Headset} label="Support desk" /> : null}
        <li className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <span className="text-sm text-white">Theme</span>
          <ThemeToggle />
        </li>
      </Group>

      {admin ? (
        <Group title="Admin">
          {ADMIN_LINKS.map((l) => (
            <Row key={l.href} href={l.href} Icon={Shield} label={l.label} />
          ))}
        </Group>
      ) : null}

      <div className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-panel px-4 py-3">
        <span className="min-w-0 truncate text-sm text-muted">{user.email}</span>
        <form action={logoutAction}>
          <button className="inline-flex shrink-0 items-center gap-2 rounded-md px-2 py-1.5 text-sm font-medium text-loss hover:bg-loss/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/70">
            <LogOut size={16} aria-hidden />
            Log out
          </button>
        </form>
      </div>
    </div>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 text-sm font-medium text-muted">{title}</h2>
      <ul className="divide-y divide-white/5 overflow-hidden rounded-lg border border-white/10 bg-panel">
        {children}
      </ul>
    </section>
  );
}

function Row({
  href,
  Icon,
  label,
  hint,
  value,
}: {
  href: string;
  Icon: LucideIcon;
  label: string;
  hint?: string;
  value?: string;
}) {
  return (
    <li>
      <Link
        href={href as Route}
        className="flex min-h-[52px] items-center gap-3 px-4 py-2.5 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold/70"
      >
        <Icon size={18} aria-hidden className="shrink-0 text-muted" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm text-white">{label}</span>
          {hint ? <span className="block text-xs text-muted">{hint}</span> : null}
        </span>
        {value ? <span className="text-sm text-muted">{value}</span> : null}
        <ChevronRight size={16} aria-hidden className="shrink-0 text-muted" />
      </Link>
    </li>
  );
}
