// The app's main menu: the same four places on desktop and mobile web, matching
// the mobile app's tabs (Home, Journal, Community, Me). Everything that isn't
// one of the first three is reached from the Me page (app/(app)/me/page.tsx).
import type { Route } from "next";

export type NavKey = "home" | "journal" | "community" | "me";

export const MAIN_NAV: { key: NavKey; href: Route; label: string }[] = [
  { key: "home", href: "/dashboard" as Route, label: "Home" },
  { key: "journal", href: "/journal" as Route, label: "Journal" },
  { key: "community", href: "/feed" as Route, label: "Community" },
  { key: "me", href: "/me" as Route, label: "Me" },
];

export const JOURNAL_TABS: { href: Route; label: string }[] = [
  { href: "/journal" as Route, label: "List" },
  { href: "/journal/calendar" as Route, label: "Calendar" },
  { href: "/analytics" as Route, label: "Stats" },
];

export const COMMUNITY_TABS: { href: Route; label: string }[] = [
  { href: "/feed" as Route, label: "Feed" },
  { href: "/leaderboard" as Route, label: "Leaderboard" },
  { href: "/discover" as Route, label: "Discover" },
];

const under = (pathname: string, base: string) =>
  pathname === base || pathname.startsWith(base + "/");

// Which menu item a page belongs to. Every other signed-in page (accounts, EA
// setup, profile, tools, admin…) is reached from Me, so Me is the fallback.
export function activeNavKey(pathname: string): NavKey {
  if (under(pathname, "/dashboard")) return "home";
  if (under(pathname, "/journal") || under(pathname, "/analytics")) return "journal";
  if (COMMUNITY_TABS.some((t) => under(pathname, t.href))) return "community";
  return "me";
}
