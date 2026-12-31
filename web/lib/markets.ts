// The markets people can follow. Shared with the mobile app: change it here,
// then copy it to bigmarkt-mobile/src/lib/markets.ts.
// `id` is ours and is what gets saved; `feed` is the price provider's name, or
// null while we have no price source for it (listed as "Coming soon").
export type MarketGroup = "Forex" | "Metals" | "Commodities" | "Indices" | "Stocks" | "Crypto" | "Volatility";
export type Market = { id: string; name: string; feed: string | null; digits: number; group: MarketGroup; also?: string };

export const MARKET_GROUPS: MarketGroup[] = ["Forex", "Metals", "Commodities", "Indices", "Stocks", "Crypto", "Volatility"];
export const MAX_WATCHED = 30;
export const DEFAULT_WATCHLIST = ["XAUUSD", "EURUSD", "GBPUSD", "BTCUSD", "US100", "V75"];

const CURRENCY: Record<string, string> = {
  AUD: "Australian dollar", CAD: "Canadian dollar", CHF: "Swiss franc", EUR: "Euro", GBP: "British pound",
  JPY: "Japanese yen", MXN: "Mexican peso", NZD: "New Zealand dollar", PLN: "Polish zloty", USD: "US dollar",
};
const fx = (id: string): Market => ({
  id,
  name: `${CURRENCY[id.slice(0, 3)]} / ${CURRENCY[id.slice(3)]}`,
  feed: `frx${id}`,
  digits: id.endsWith("JPY") ? 3 : /MXN|PLN/.test(id) ? 4 : 5,
  group: "Forex",
});
const m = (group: MarketGroup, id: string, name: string, feed: string, digits: number, also?: string): Market => ({
  id, name, feed, digits, group, also,
});
const soon = (group: MarketGroup, id: string, name: string, also?: string): Market => ({ id, name, feed: null, digits: 2, group, also });

export const MARKETS: Market[] = [
  m("Metals", "XAUUSD", "Gold", "frxXAUUSD", 2, "xau"),
  m("Metals", "XAGUSD", "Silver", "frxXAGUSD", 3, "xag"),
  m("Metals", "XPTUSD", "Platinum", "frxXPTUSD", 2),
  m("Metals", "XPDUSD", "Palladium", "frxXPDUSD", 2),
  ...[
    "EURUSD", "GBPUSD", "USDJPY", "USDCAD", "USDCHF", "AUDUSD", "NZDUSD", "EURGBP", "EURJPY", "GBPJPY",
    "EURCAD", "EURCHF", "EURAUD", "EURNZD", "GBPAUD", "GBPCAD", "GBPCHF", "GBPNZD", "AUDJPY", "AUDCAD",
    "AUDCHF", "AUDNZD", "NZDJPY", "USDMXN", "USDPLN",
  ].map(fx),
  m("Crypto", "BTCUSD", "Bitcoin", "cryBTCUSD", 2),
  m("Crypto", "ETHUSD", "Ethereum", "cryETHUSD", 2),
  soon("Crypto", "SOLUSD", "Solana"),
  soon("Crypto", "XRPUSD", "XRP", "ripple"),
  soon("Crypto", "BNBUSD", "BNB", "binance"),
  soon("Crypto", "DOGEUSD", "Dogecoin"),
  soon("Crypto", "ADAUSD", "Cardano"),
  soon("Crypto", "LTCUSD", "Litecoin"),
  soon("Commodities", "USOIL", "US crude oil", "wti"),
  soon("Commodities", "UKOIL", "UK crude oil", "brent"),
  soon("Commodities", "NATGAS", "Natural gas", "ngas"),
  soon("Stocks", "AAPL", "Apple"),
  soon("Stocks", "MSFT", "Microsoft"),
  soon("Stocks", "NVDA", "Nvidia"),
  soon("Stocks", "TSLA", "Tesla"),
  soon("Stocks", "AMZN", "Amazon"),
  soon("Stocks", "GOOGL", "Alphabet", "google"),
  soon("Stocks", "META", "Meta", "facebook"),
  soon("Stocks", "NFLX", "Netflix"),
  soon("Stocks", "AMD", "AMD", "advanced micro devices"),
  soon("Stocks", "COIN", "Coinbase"),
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
  m("Indices", "NL25", "Netherlands 25", "OTC_AEX", 2, "aex"),
  m("Indices", "SUI20", "Swiss 20", "OTC_SSMI", 2, "smi"),
  ...[10, 25, 50, 75, 100].map((n) => m("Volatility", `V${n}`, `Volatility ${n}`, `R_${n}`, n === 50 || n === 75 ? 4 : n === 100 ? 2 : 3)),
  ...[10, 25, 50, 75, 100].map((n) => m("Volatility", `V${n}S`, `Volatility ${n} (1s)`, `1HZ${n}V`, 2, "1 second")),
  ...[15, 30, 90].map((n) => m("Volatility", `V${n}S`, `Volatility ${n} (1s)`, `1HZ${n}V`, 3, "1 second")),
  m("Volatility", "BOOM300", "Boom 300", "BOOM300N", 3),
  m("Volatility", "BOOM500", "Boom 500", "BOOM500", 3),
  m("Volatility", "BOOM1000", "Boom 1000", "BOOM1000", 3),
  m("Volatility", "BOOM600", "Boom 600", "BOOM600", 3),
  m("Volatility", "BOOM900", "Boom 900", "BOOM900", 3),
  m("Volatility", "CRASH300", "Crash 300", "CRASH300N", 3),
  m("Volatility", "CRASH500", "Crash 500", "CRASH500", 3),
  m("Volatility", "CRASH1000", "Crash 1000", "CRASH1000", 3),
  m("Volatility", "CRASH600", "Crash 600", "CRASH600", 3),
  m("Volatility", "CRASH900", "Crash 900", "CRASH900", 3),
  ...[10, 25, 50, 75, 100].map((n) => m("Volatility", `JUMP${n}`, `Jump ${n}`, `JD${n}`, 2)),
  ...[1, 2, 3, 4, 5].map((n) => m("Volatility", `STEP${n}00`, `Step ${n}00`, n === 1 ? "stpRNG" : `stpRNG${n}`, 1)),
];

const BY_ID = new Map(MARKETS.map((x) => [x.id, x]));
export const findMarket = (id: string) => BY_ID.get(id);

// Known markets with a price only, no repeats, at most MAX_WATCHED.
export const cleanWatchlist = (ids: readonly string[]) =>
  [...new Set(ids)].filter((id) => BY_ID.get(id)?.feed).slice(0, MAX_WATCHED);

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
