// Helpers for the admin activity view. See migration 0087_user_activity.

export const ACTIVITY_KEEP_DAYS = 90; // stated in the privacy policy

// Names a device plainly. Order matters: Android user agents say Linux, and
// Chrome's and Edge's say Safari.
export function describeDevice(ua: string | null, homeScreen: boolean): string {
  const s = ua ?? "";
  const os = /iPhone/i.test(s) ? "iPhone"
    : /iPad/i.test(s) ? "iPad"
    : /Android/i.test(s) ? "Android"
    : /Windows/i.test(s) ? "Windows"
    : /Macintosh/i.test(s) ? "Mac"
    : /CrOS/i.test(s) ? "Chromebook"
    : /Linux/i.test(s) ? "Linux"
    : null;
  if (!os) return "Unknown device";
  if (homeScreen) return `${os}, home screen`;
  const browser = /Edg(e|A|iOS)?\//i.test(s) ? "Edge"
    : /OPR\/|Opera/i.test(s) ? "Opera"
    : /SamsungBrowser/i.test(s) ? "Samsung Internet"
    : /Firefox|FxiOS/i.test(s) ? "Firefox"
    : /Chrome|CriOS/i.test(s) ? "Chrome"
    : /Safari/i.test(s) ? "Safari"
    : null;
  return browser ? `${os}, ${browser}` : os;
}

type Seen = { last_active: string | null; last_login: string | null };

// The last recorded visit or login, whichever is later. Visits have only been
// recorded since 27 December 2026, so a login can be all there is.
export function lastSeen(s: Seen | undefined): string | null {
  const login = s?.last_login ?? null;
  const visit = s?.last_active ?? null;
  if (!login || !visit) return visit ?? login;
  return Date.parse(visit) >= Date.parse(login) ? visit : login;
}

// Most recently seen first. People never seen keep the order they came in.
export function sortBySeen<T extends { id: string }>(people: T[], seen: Map<string, Seen>): T[] {
  const at = (p: T) => Date.parse(lastSeen(seen.get(p.id)) ?? "") || 0;
  return [...people].sort((a, b) => at(b) - at(a));
}

export function timeAgo(iso: string | null, now = Date.now()): string {
  if (!iso) return "—";
  const min = Math.floor((now - new Date(iso).getTime()) / 60_000);
  if (min < 6) return "Just now"; // visits are recorded every 5 minutes
  if (min < 60) return `${min} min ago`;
  if (min < 24 * 60) return `${Math.floor(min / 60)}h ago`;
  const days = Math.floor(min / (24 * 60));
  return days === 1 ? "1 day ago" : `${days} days ago`;
}

const names = new Intl.DisplayNames(["en"], { type: "region" });

export function countryName(code: string | null): string | null {
  if (!code) return null;
  try {
    return names.of(code) ?? code;
  } catch {
    return code;
  }
}
