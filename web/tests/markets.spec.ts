import { describe, expect, it } from "vitest";
import { cleanWatchlist, dayChange, DEFAULT_WATCHLIST, fmtPrice, MARKET_GROUPS, MARKETS, MAX_WATCHED, searchMarkets } from "@/lib/markets";

describe("markets", () => {
  it("has unique ids the database accepts", () => {
    expect(new Set(MARKETS.map((m) => m.id)).size).toBe(MARKETS.length);
    expect(new Set(MARKETS.map((m) => m.feed ?? m.id)).size).toBe(MARKETS.length);
    for (const m of MARKETS) expect(m.id).toMatch(/^[A-Z0-9]{2,15}$/);
    expect(cleanWatchlist(DEFAULT_WATCHLIST)).toEqual(DEFAULT_WATCHLIST);
  });
  it("finds markets by the names traders use", () => {
    const first = (t: string) => searchMarkets(t, null)[0]?.id;
    expect([first("gold"), first("nas100"), first("eur/usd"), first("v75"), first("dow")]).toEqual(["XAUUSD", "US100", "EURUSD", "V75", "US30"]);
    expect(searchMarkets("gold", "Forex")).toEqual([]);
  });
  it("has every group, and can't save a market without a price", () => {
    for (const g of MARKET_GROUPS) expect(searchMarkets("", g).length).toBeGreaterThan(0);
    expect(searchMarkets("tesla", "Stocks")[0]).toMatchObject({ id: "TSLA", feed: null });
    expect(cleanWatchlist(["TSLA", "USOIL", "EURUSD"])).toEqual(["EURUSD"]);
  });
  it("cleans a saved list", () => {
    expect(cleanWatchlist(["XAUUSD", "NOPE", "XAUUSD"])).toEqual(["XAUUSD"]);
    expect(cleanWatchlist(MARKETS.map((m) => m.id))).toHaveLength(MAX_WATCHED);
  });
  it("shows price and change", () => {
    expect(fmtPrice(3576.9, 2)).toBe("3,576.90");
    expect(dayChange({ price: 110, prev: 100 })).toBeCloseTo(10);
    expect(dayChange({ price: 110, prev: null })).toBeNull();
  });
});
