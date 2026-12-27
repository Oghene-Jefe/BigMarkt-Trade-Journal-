"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const EVERY_MS = 5 * 60_000;
let lastSent = 0;

function ping() {
  if (document.visibilityState !== "visible" || Date.now() - lastSent < EVERY_MS) return;
  lastSent = Date.now();
  const home =
    (navigator as Navigator & { standalone?: boolean }).standalone === true ||
    window.matchMedia("(display-mode: standalone)").matches;
  fetch(`/api/activity${home ? "?home=1" : ""}`, { method: "POST", keepalive: true }).catch(() => {});
}

// Notes that someone is using BigMarkt: on opening, moving between pages and
// coming back to the tab, at most every five minutes. The page isn't sent.
export default function ActivityPing() {
  const pathname = usePathname();
  useEffect(ping, [pathname]);
  useEffect(() => {
    document.addEventListener("visibilitychange", ping);
    return () => document.removeEventListener("visibilitychange", ping);
  }, []);
  return null;
}
