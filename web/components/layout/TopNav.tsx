"use client";

import Link from "next/link";
import type { Route } from "next";
import { usePathname } from "next/navigation";
import { Bell } from "lucide-react";
import { MAIN_NAV, activeNavKey } from "@/lib/nav";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/70 focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

// Header navigation. The four links show from md up; below that the bottom bar
// (MobileNav) carries them and only the bell stays here.
export default function TopNav({ unreadCount }: { unreadCount: number }) {
  const active = activeNavKey(usePathname());

  return (
    <>
      <nav aria-label="Main" className="hidden items-center gap-1 text-sm md:flex">
        {MAIN_NAV.map((item) => (
          <Link
            key={item.key}
            href={item.href}
            aria-current={item.key === active ? "page" : undefined}
            className={`rounded-md px-3 py-1.5 font-medium transition-colors ${FOCUS} ${
              item.key === active ? "bg-gold/10 text-gold" : "text-muted hover:bg-white/5 hover:text-white"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <Link
        href={"/notifications" as Route}
        aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}
        className={`relative rounded-md p-1 text-muted hover:text-white ${FOCUS}`}
      >
        <Bell size={18} aria-hidden />
        {unreadCount > 0 ? (
          <span className="absolute -right-1 -top-1 inline-flex min-w-[16px] items-center justify-center rounded-full bg-loss px-1 text-[10px] font-bold text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        ) : null}
      </Link>
    </>
  );
}
