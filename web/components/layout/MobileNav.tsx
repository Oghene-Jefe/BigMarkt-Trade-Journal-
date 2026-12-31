"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, BookOpen, ChartLine, User, type LucideIcon } from "lucide-react";
import { MAIN_NAV, activeNavKey, type NavKey } from "@/lib/nav";

const ICONS: Record<NavKey, LucideIcon> = {
  home: Home,
  journal: BookOpen,
  markets: ChartLine,
  me: User,
};

export default function MobileNav() {
  const active = activeNavKey(usePathname());

  return (
    <nav
      aria-label="Main"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/10 bg-panel pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="flex items-stretch">
        {MAIN_NAV.map((item) => {
          const Icon = ICONS[item.key];
          const isActive = item.key === active;
          return (
            <li key={item.key} className="flex-1">
              <Link
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 text-xs font-medium transition-colors ${
                  isActive ? "text-gold" : "text-muted hover:text-white"
                }`}
              >
                <Icon size={20} aria-hidden />
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
