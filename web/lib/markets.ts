// The markets people can follow. Shared with the mobile app: change it here,
// then copy it to bigmarkt-mobile/src/lib/markets.ts.
// `id` is ours and is what gets saved; `feed` is the price provider's name.
export type MarketGroup = "Metals" | "Forex" | "Crypto" | "Indices" | "Volatility";
export type Market = { id: string; name: string; feed: string; digits: number; group: MarketGroup; also?: string };

export const MARKET_GROUPS: MarketGroup[] = ["Metals", "Forex", "Crypto", "Indices", "Volatility"];
export const MAX_WATCHED = 30;
export const DEFAULT_WATCHLIST = ["XAUUSD", "EURUSD", "GBPUSD", "BTCUSD", "US100", "V75"];

const CURRENCY: Record<string, string> = {
  AUD: "Australian dollar", CAD: "Canadian dollar", CHF: "Swiss franc", EUR: "Euro", GBP: "British pound",
  JPY: "Japanese yen", NZD: "New Zealand dollar", USD: "US dollar",
};
const fx = (id: string): Market => ({
  id,
  name: `${CURRENCY[id.slice(0, 3)]} / ${CURRENCY[id.slice(3)]}`,
  feed: `frx${id}`,
  digits: id.endsWith("JPY") ? 3 : 5,
  group: "Forex",
});
const m = (group: MarketGroup, id: string, name: string, feed: string, digits: number, also?: string): Market => ({
  id, name, feed, digits, group, also,
});

export const MARKETS: Market[] = [
  m("Metals", "XAUUSD", "Gold", "frxXAUUSD", 2, "xau"),
  m("Metals", "XAGUSD", "Silver", "frxXAGUSD", 3, "xag"),
  m("Metals", "XPTUSD", "Platinum", "frxXPTUSD", 2),
  m("Metals", "XPDUSD", "Palladium", "frxXPDUSD", 2),
  ...[
    "EURUSD", "GBPUSD", "USDJPY", "USDCAD", "USDCHF", "AUDUSD", "NZDUSD", "EURGBP", "EURJPY", "GBPJPY",
    "EURCAD", "EURCHF", "EURAUD", "EURNZD", "GBPAUD", "GBPCAD", "GBPCHF", "GBPNZD", "AUDJPY", "AUDCAD",
    "AUDCHF", "AUDNZD", "NZDJPY",
  ].map(fx),
  m("Crypto", "BTCUSD", "Bitcoin", "cryBTCUSD", 2),
  m("Crypto", "ETHUSD", "Ethereum", "cryETHUSD", 2),
  m("Indices", "US100", "US Tech 100", "OTC_NDX", 2, "nasdaq nas100 ustec"),
  m("Indices", "US30", "Wall Street 30", "OTC_DJI", 2, "dow jones dj30"),
  m("Indices", "US500", "US 500", "OTC_SPC", 2, "s&p spx500"),
  m("Indices", "GER40", "Germany 40", "OTC_GDAXI", 2, "dax de40"),
  m("Indices", "UK100", "UK 100", "OTC_FTSE", 2, "ftse"),
  m("Indices", "JP225", "Japan 225", "OTC_N225", 2, "nikkei"),
  m("Indices", "FRA40", "France 40", "OTC_FCHI", 2, "cac"),
  m("Indices", "EU50", "Euro 50", "OTC_SX5E", 2, "stoxx"),
  m("Indices", "AUS200", "Australia 200", "OTC_AS51", 2, "asx"),
  m("Indices", "HK50", "Hong Kong 50", "OTC_HSI", 2, "hang seng"),
  ...[10, 25, 50, 75, 100].map((n) => m("Volatility", `V${n}`, `Volatility ${n}`, `R_${n}`, n === 50 || n === 75 ? 4 : n === 100 ? 2 : 3)),
  ...[10, 25, 50, 75, 100].map((n) => m("Volatility", `V${n}S`, `Volatility ${n} (1s)`, `1HZ${n}V`, 2, "1 second")),
  m("Volatility", "BOOM300", "Boom 300", "BOOM300N", 3),
  m("Volatility", "BOOM500", "Boom 500", "BOOM500", 3),
  m("Volatility", "BOOM1000", "Boom 1000", "BOOM1000", 3),
  m("Volatility", "CRASH300", "Crash 300", "CRASH300N", 3),
  m("Volatility", "CRASH500", "Crash 500", "CRASH500", 3),
  m("Volatility", "CRASH1000", "Crash 1000", "CRASH1000", 3),
  ...[10, 25, 50, 75, 100].map((n) => m("Volatility", `JUMP${n}`, `Jump ${n}`, `JD${n}`, 2)),
  m("Volatility", "STEP100", "Step 100", "stpRNG", 1),
];

const BY_ID = new Map(MARKETS.map((x) => [x.id, x]));
export const findMarket = (id: string) => BY_ID.get(id);

// Known markets only, no repeats, at most MAX_WATCHED.
export const cleanWatchlist = (ids: readonly string[]) =>
  [...new Set(ids)].filter((id) => BY_ID.has(id)).slice(0, MAX_WATCHED);

export function searchMarkets(text: string, group: MarketGroup | null): Market[] {
  const words = text.toLowerCase().replace(/\//g, "").split(/\s+/).filter(Boolean);
  return MARKETS.filter((x) => {
    if (group && x.group !== group) return false;
    const hay = `${x.id} ${x.name} ${x.also ?? ""}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

export const fmtPrice = (n: number, digits: number) =>
  n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });

// Change since yesterday's close, in percent.
export const dayChange = (q: { price: number; prev: number | null }) =>
  q.prev ? ((q.price - q.prev) / q.prev) * 100 : null;
