"use client";

import { useEffect, useRef, useState } from "react";
import { PriceFeed, type FeedState } from "@/lib/price-feed";

// Live prices while the page is on screen; paused when the tab is hidden.
export function usePriceFeed(ids: string[]): FeedState {
  const [state, setState] = useState<FeedState>({ quotes: {}, status: "connecting" });
  const feed = useRef<PriceFeed | null>(null);
  const key = ids.join(",");

  useEffect(() => {
    const f = new PriceFeed(setState);
    feed.current = f;
    const sync = () => (document.hidden ? f.stop() : f.start());
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      document.removeEventListener("visibilitychange", sync);
      f.stop();
      feed.current = null;
    };
  }, []);

  useEffect(() => {
    feed.current?.watch(key ? key.split(",") : []);
  }, [key]);

  return state;
}
