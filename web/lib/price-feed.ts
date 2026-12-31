// Live prices, straight from the provider to the person's device: nothing goes
// through our server or gets stored. Shared with the mobile app: change it here,
// then copy it to bigmarkt-mobile/src/lib/price-feed.ts.
import { findMarket } from "@/lib/markets";

const URL = "wss://api.derivws.com/trading/v1/options/ws/public";
const REFRESH_MS = 5 * 60_000; // yesterday's close and which markets are open
const PING_MS = 30_000;
const NOTIFY_MS = 400; // some markets tick every second, so batch redraws
const QUIET_MS = 45_000; // no word at all for this long means the line is dead

export type Quote = { price: number; prev: number | null; open: boolean };
export type FeedStatus = "connecting" | "live" | "offline";
export type FeedState = { quotes: Record<string, Quote>; status: FeedStatus };

type Reply = {
  msg_type?: string;
  echo_req?: { ticks_history?: string };
  tick?: { symbol?: string; quote?: number };
  candles?: { close: number }[];
  active_symbols?: { underlying_symbol: string; exchange_is_open: number }[];
};

export class PriceFeed {
  private ws: WebSocket | null = null;
  private ids = new Set<string>();
  private byFeed = new Map<string, string>();
  private asked = new Set<string>();
  private price: Record<string, number> = {};
  private prev: Record<string, number> = {};
  private closed = new Set<string>();
  private status: FeedStatus = "connecting";
  private timers: ReturnType<typeof setInterval>[] = [];
  private retry: ReturnType<typeof setTimeout> | null = null;
  private notifyTimer: ReturnType<typeof setTimeout> | null = null;
  private fails = 0;
  private heard = 0;
  private running = false;

  constructor(private onChange: (s: FeedState) => void) {}

  // Which markets to follow. Safe to call again whenever the list changes.
  watch(ids: readonly string[]) {
    this.ids = new Set(ids);
    this.byFeed = new Map([...this.ids].map((id) => [findMarket(id)?.feed ?? id, id]));
    if (this.isOpen()) this.askForNew();
    this.notify();
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.connect();
  }

  stop() {
    this.running = false;
    if (this.retry) clearTimeout(this.retry);
    if (this.notifyTimer) clearTimeout(this.notifyTimer);
    this.retry = this.notifyTimer = null;
    this.drop();
  }

  private isOpen() {
    return this.ws?.readyState === 1;
  }

  private drop() {
    this.timers.forEach(clearInterval);
    this.timers = [];
    const ws = this.ws;
    this.ws = null;
    if (ws) {
      ws.onopen = ws.onmessage = ws.onclose = ws.onerror = null;
      try {
        ws.close();
      } catch {
        // Already gone.
      }
    }
  }

  private connect() {
    this.drop();
    let ws: WebSocket;
    try {
      ws = new WebSocket(URL);
    } catch {
      this.lost();
      return;
    }
    this.ws = ws;
    this.heard = Date.now();
    this.timers.push(
      setInterval(() => {
        if (Date.now() - this.heard > QUIET_MS) this.lost();
        else this.send({ ping: 1 });
      }, PING_MS),
      setInterval(() => this.refresh(), REFRESH_MS),
    );
    ws.onopen = () => {
      this.asked.clear();
      this.send({ active_symbols: "brief" });
      this.askForNew();
    };
    ws.onmessage = (e) => {
      this.heard = Date.now();
      try {
        this.read(JSON.parse(String(e.data)) as Reply);
      } catch {
        // Not something we understand.
      }
    };
    ws.onerror = ws.onclose = () => this.lost();
  }

  private lost() {
    this.drop();
    if (!this.running) return;
    this.fails++;
    this.status = "offline";
    this.notify();
    if (this.retry) clearTimeout(this.retry);
    this.retry = setTimeout(() => this.connect(), Math.min(30_000, 1000 * 2 ** Math.min(this.fails, 5)));
  }

  private send(o: object) {
    if (this.isOpen()) this.ws!.send(JSON.stringify(o));
  }

  private askDay(feed: string) {
    this.send({ ticks_history: feed, style: "candles", granularity: 86400, count: 2, end: "latest" });
  }

  private askForNew() {
    for (const feed of this.byFeed.keys()) {
      if (this.asked.has(feed)) continue;
      this.asked.add(feed);
      this.askDay(feed);
      this.send({ ticks: feed, subscribe: 1 });
    }
  }

  private refresh() {
    this.send({ active_symbols: "brief" });
    for (const feed of this.byFeed.keys()) this.askDay(feed);
  }

  private read(d: Reply) {
    if (d.active_symbols) {
      this.closed = new Set(d.active_symbols.filter((s) => !s.exchange_is_open).map((s) => s.underlying_symbol));
    } else if (d.candles?.length) {
      const feed = d.echo_req?.ticks_history;
      if (!feed) return;
      const last = d.candles[d.candles.length - 1]!.close;
      if (d.candles.length > 1) this.prev[feed] = d.candles[d.candles.length - 2]!.close;
      this.price[feed] ??= last; // closed markets don't tick
    } else if (d.tick?.symbol && typeof d.tick.quote === "number") {
      this.price[d.tick.symbol] = d.tick.quote;
    } else return;
    this.fails = 0;
    this.status = "live";
    this.notify();
  }

  private notify() {
    if (this.notifyTimer) return;
    this.notifyTimer = setTimeout(() => {
      this.notifyTimer = null;
      const quotes: Record<string, Quote> = {};
      for (const [feed, id] of this.byFeed) {
        const price = this.price[feed];
        if (price != null) quotes[id] = { price, prev: this.prev[feed] ?? null, open: !this.closed.has(feed) };
      }
      this.onChange({ quotes, status: this.status });
    }, NOTIFY_MS);
  }
}
