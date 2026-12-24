"use client";

import Link from "next/link";
import type { Route } from "next";
import { usePathname } from "next/navigation";

// Tabs that join sibling pages into one section (Journal, Community). Each tab
// is a normal page link, so existing URLs and bookmarks keep working.
export default function SectionTabs({
  label,
  tabs,
}: {
  label: string;
  tabs: { href: Route; label: string }[];
}) {
  const pathname = usePathname();
  return (
    <nav aria-label={label} className="flex gap-1 rounded-lg border border-white/10 bg-panel p-1">
      {tabs.map((t) => {
        const active = pathname === t.href;
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={`flex-1 rounded-md px-3 py-2 text-center text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/70 ${
              active ? "bg-gold/15 text-gold" : "text-muted hover:text-white"
            }`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
