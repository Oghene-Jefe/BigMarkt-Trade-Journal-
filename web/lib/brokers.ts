export type BrokerStatus = "supported" | "partial" | "unsupported" | "inactive";
export type BrokerCategory = "forex" | "crypto" | "futures" | "stocks" | "prop_firm";

export type Broker = {
  id: string;
  name: string;
  status: BrokerStatus;
  categories: BrokerCategory[];
  // What BigMarkt can record from where that works, otherwise what the broker
  // offers. The EA is MT5 only, so never list MT4 on a broker with an EA.
  platform: string[];
  prop_firm: boolean;
  notes: string;
  website?: string;
  connectPath?: string;
  eaDownload?: boolean;
};

// `dotClass` is a Tailwind background utility for a small status dot the
// callers render as <span class="h-2 w-2 rounded-full ${dotClass}" />.
// Replaced emoji glyphs (🟢🟡🔴⚫) that didn't fit the broader operational-UI
// no-emoji rule.
export const STATUS_META: Record<
  BrokerStatus,
  { label: string; color: string; bg: string; dotClass: string }
> = {
  supported: {
    label: "Supported",
    color: "text-emerald-400",
    bg: "bg-emerald-500/10 border-emerald-500/30",
    dotClass: "bg-emerald-400",
  },
  partial: {
    label: "Partial",
    color: "text-amber-400",
    bg: "bg-amber-500/10 border-amber-500/30",
    dotClass: "bg-amber-400",
  },
  unsupported: {
    label: "Unsupported",
    color: "text-rose-400",
    bg: "bg-rose-500/10 border-rose-500/30",
    dotClass: "bg-rose-400",
  },
  inactive: {
    label: "Inactive",
    color: "text-white/40",
    bg: "bg-white/5 border-white/10",
    dotClass: "bg-white/30",
  },
};

export const BROKERS: Broker[] = [
  // ── SUPPORTED — Retail Forex / Crypto ──────────────────────────────────────
  {
    id: "ic-markets",
    name: "IC Markets",
    status: "supported",
    categories: ["forex", "futures"],
    platform: ["MT5"],
    prop_firm: false,
    notes:
      "Records trades automatically from MT5. On MT4 or cTrader, add your trades manually.",
    website: "https://www.icmarkets.com",
    eaDownload: true,
  },
  {
    id: "pepperstone",
    name: "Pepperstone",
    status: "supported",
    categories: ["forex", "futures"],
    platform: ["MT5"],
    prop_firm: false,
    notes:
      "Records trades automatically from MT5. On MT4 or cTrader, add your trades manually.",
    website: "https://pepperstone.com",
    eaDownload: true,
  },
  {
    id: "exness",
    name: "Exness",
    status: "supported",
    categories: ["forex", "crypto"],
    platform: ["MT5"],
    prop_firm: false,
    notes:
      "Records trades automatically from MT5, on standard and pro accounts. On MT4, add your trades manually.",
    website: "https://www.exness.com",
    eaDownload: true,
  },
  {
    id: "xm",
    name: "XM",
    status: "supported",
    categories: ["forex"],
    platform: ["MT5"],
    prop_firm: false,
    notes:
      "Records trades automatically from MT5, on Micro, Standard and Ultra Low accounts. On MT4, add your trades manually.",
    website: "https://www.xm.com",
    eaDownload: true,
  },
  {
    id: "fbs",
    name: "FBS",
    status: "supported",
    categories: ["forex"],
    platform: ["MT5"],
    prop_firm: false,
    notes:
      "Records trades automatically from MT5. On MT4, add your trades manually.",
    website: "https://fbs.com",
    eaDownload: true,
  },
  {
    id: "octafx",
    name: "OctaFX",
    status: "supported",
    categories: ["forex"],
    platform: ["MT5"],
    prop_firm: false,
    notes:
      "Records trades automatically from MT5. On MT4, add your trades manually.",
    website: "https://www.octafx.com",
    eaDownload: true,
  },
  {
    id: "hfm",
    name: "HFM / HF Markets",
    status: "supported",
    categories: ["forex"],
    platform: ["MT5"],
    prop_firm: false,
    notes:
      "Records trades automatically from MT5. On MT4, add your trades manually.",
    website: "https://www.hfm.com",
    eaDownload: true,
  },
  {
    id: "axess-markets",
    name: "Axess Markets",
    status: "supported",
    categories: ["forex"],
    platform: ["MT5"],
    prop_firm: false,
    notes:
      "Records trades automatically from MT5. On MT4, add your trades manually.",
    website: "https://www.axessmarkets.com",
    eaDownload: true,
  },
  {
    id: "hantec-markets",
    name: "Hantec Markets",
    status: "supported",
    categories: ["forex"],
    platform: ["MT5"],
    prop_firm: false,
    notes:
      "Records trades automatically from MT5. On MT4, add your trades manually.",
    website: "https://www.hantecmarkets.com",
    eaDownload: true,
  },
  {
    id: "fp-markets",
    name: "FP Markets",
    status: "supported",
    categories: ["forex", "futures"],
    platform: ["MT5"],
    prop_firm: false,
    notes:
      "Records trades automatically from MT5. On MT4 or cTrader, add your trades manually.",
    website: "https://www.fpmarkets.com",
    eaDownload: true,
  },
  {
    id: "tickmill",
    name: "Tickmill",
    status: "supported",
    categories: ["forex"],
    platform: ["MT5"],
    prop_firm: false,
    notes:
      "Records trades automatically from MT5, including Pro and VIP accounts. On MT4, add your trades manually.",
    website: "https://www.tickmill.com",
    eaDownload: true,
  },
  {
    id: "vantage-markets",
    name: "Vantage Markets",
    status: "supported",
    categories: ["forex"],
    platform: ["MT5"],
    prop_firm: false,
    notes:
      "Records trades automatically from MT5. On MT4 or cTrader, add your trades manually.",
    website: "https://www.vantagemarkets.com",
    eaDownload: true,
  },
  {
    id: "blackbull-markets",
    name: "BlackBull Markets",
    status: "supported",
    categories: ["forex"],
    platform: ["MT5"],
    prop_firm: false,
    notes:
      "Records trades automatically from MT5, on ECN, Prime and Institutional accounts. On MT4, add your trades manually.",
    website: "https://blackbull.com",
    eaDownload: true,
  },
  {
    id: "eightcap",
    name: "EightCap",
    status: "supported",
    categories: ["forex", "crypto"],
    platform: ["MT5"],
    prop_firm: false,
    notes:
      "Records trades automatically from MT5, including crypto CFDs. On MT4, add your trades manually.",
    website: "https://www.eightcap.com",
    eaDownload: true,
  },
  {
    id: "axi",
    name: "Axi",
    status: "partial",
    categories: ["forex"],
    platform: ["MT4"],
    prop_firm: false,
    notes:
      "Automatic recording needs MT5. On MT4, add your trades manually.",
    website: "https://www.axi.com",
  },
  {
    id: "admirals",
    name: "Admirals",
    status: "supported",
    categories: ["forex", "stocks"],
    platform: ["MT5"],
    prop_firm: false,
    notes:
      "Records trades automatically from MT5, including Supreme Edition. On MT4, add your trades manually.",
    website: "https://admiralmarkets.com",
    eaDownload: true,
  },
  {
    id: "fxtm",
    name: "FXTM",
    status: "supported",
    categories: ["forex"],
    platform: ["MT5"],
    prop_firm: false,
    notes:
      "Records trades automatically from MT5. On MT4, add your trades manually.",
    website: "https://www.fxtm.com",
    eaDownload: true,
  },
  {
    id: "eglobal",
    name: "eGlobal / MarketsForYou",
    status: "supported",
    categories: ["forex"],
    platform: ["MT5"],
    prop_firm: false,
    notes:
      "Records trades automatically from MT5, on eGlobal and MarketsForYou accounts. On MT4, add your trades manually.",
    website: "https://www.marketsforyou.com",
    eaDownload: true,
  },
  {
    id: "alpari",
    name: "Alpari",
    status: "supported",
    categories: ["forex"],
    platform: ["MT5"],
    prop_firm: false,
    notes:
      "Records trades automatically from MT5. On MT4, add your trades manually.",
    website: "https://alpari.com",
    eaDownload: true,
  },
  {
    id: "roboforex",
    name: "RoboForex",
    status: "supported",
    categories: ["forex", "crypto"],
    platform: ["MT5"],
    prop_firm: false,
    notes:
      "Records trades automatically from MT5, on Pro and ECN accounts. On MT4, add your trades manually.",
    website: "https://roboforex.com",
    eaDownload: true,
  },
  {
    id: "fxgt",
    name: "FXGT",
    status: "supported",
    categories: ["forex", "crypto"],
    platform: ["MT5"],
    prop_firm: false,
    notes:
      "Records forex and crypto CFD trades automatically from MT5. On MT4, add your trades manually.",
    website: "https://www.fxgt.com",
    eaDownload: true,
  },
  {
    id: "thinkmarkets",
    name: "ThinkMarkets",
    status: "supported",
    categories: ["forex"],
    platform: ["MT5"],
    prop_firm: false,
    notes:
      "Records trades automatically from MT5. On MT4 or ThinkTrader, add your trades manually.",
    website: "https://www.thinkmarkets.com",
    eaDownload: true,
  },

  // ── SUPPORTED — Crypto Exchanges ───────────────────────────────────────────
  {
    id: "binance",
    name: "Binance",
    status: "supported",
    categories: ["crypto"],
    platform: ["WebSocket API"],
    prop_firm: false,
    notes:
      "Connect a read-only API key — spot and futures fills stream in over the user-data WebSocket with no polling delay.",
    website: "https://www.binance.com",
    connectPath: "/exchanges/binance",
  },
  {
    id: "bybit",
    name: "Bybit",
    status: "supported",
    categories: ["crypto"],
    platform: ["WebSocket API"],
    prop_firm: false,
    notes:
      "Read-only API key with no withdraw permission. We validate the key on connect and stream order updates live.",
    website: "https://www.bybit.com",
    connectPath: "/exchanges/bybit",
  },
  {
    id: "coinbase-advanced",
    name: "Coinbase Advanced",
    status: "supported",
    categories: ["crypto"],
    platform: ["WebSocket API"],
    prop_firm: false,
    notes:
      "Advanced Trade view-only API key. Real-time fills over the authenticated WebSocket channel.",
    website: "https://www.coinbase.com/advanced-trade",
    connectPath: "/exchanges/coinbase",
  },

  // ── SUPPORTED — Prop Firms ─────────────────────────────────────────────────
  {
    id: "ftmo",
    name: "FTMO",
    status: "supported",
    categories: ["prop_firm", "forex"],
    platform: ["MT5"],
    prop_firm: true,
    notes:
      "FTMO permits read-only EAs that only read trade history. Works with MT5. On MT4, add your trades manually. Journal-only: the EA reads your trades and never places any.",
    website: "https://ftmo.com",
    eaDownload: true,
  },
  {
    id: "my-forex-funds",
    name: "My Forex Funds",
    status: "supported",
    categories: ["prop_firm", "forex"],
    platform: ["MT5"],
    prop_firm: true,
    notes:
      "Read-only EA is allowed under their rules. Works with MT5. On MT4, add your trades manually. Journal-only: the EA reads your trades and never places any.",
    website: "https://myforexfunds.com",
    eaDownload: true,
  },
  {
    id: "e8-funding",
    name: "E8 Funding",
    status: "supported",
    categories: ["prop_firm", "forex"],
    platform: ["MT5"],
    prop_firm: true,
    notes:
      "Records trades automatically from MT5. On MT4, add your trades manually. Journal-only: the EA reads your trades and never places any.",
    website: "https://e8funding.com",
    eaDownload: true,
  },
  {
    id: "true-forex-funds",
    name: "True Forex Funds",
    status: "supported",
    categories: ["prop_firm", "forex"],
    platform: ["MT5"],
    prop_firm: true,
    notes:
      "Records trades automatically from MT5. On MT4, add your trades manually. Journal-only: the EA reads your trades and never places any.",
    website: "https://trueforexfunds.com",
    eaDownload: true,
  },
  {
    id: "fundednext",
    name: "FundedNext",
    status: "supported",
    categories: ["prop_firm", "forex"],
    platform: ["MT5"],
    prop_firm: true,
    notes:
      "Records trades automatically from MT5. On MT4, add your trades manually. Journal-only: the EA reads your trades and never places any.",
    website: "https://fundednext.com",
    eaDownload: true,
  },
  {
    id: "funded-engineer",
    name: "Funded Engineer",
    status: "supported",
    categories: ["prop_firm", "forex"],
    platform: ["MT5"],
    prop_firm: true,
    notes:
      "MT5 EA works on Funded Engineer challenge and funded accounts. Journal-only.",
    website: "https://fundedengineer.com",
    eaDownload: true,
  },
  {
    id: "alpha-capital-group",
    name: "Alpha Capital Group",
    status: "supported",
    categories: ["prop_firm", "forex"],
    platform: ["MT5"],
    prop_firm: true,
    notes:
      "Records trades automatically from MT5. On MT4, add your trades manually. Journal-only: the EA reads your trades and never places any.",
    website: "https://alphacapitalgroup.uk",
    eaDownload: true,
  },
  {
    id: "instant-funding",
    name: "Instant Funding",
    status: "supported",
    categories: ["prop_firm", "forex"],
    platform: ["MT5"],
    prop_firm: true,
    notes:
      "Records trades automatically from MT5. On MT4, add your trades manually. Journal-only: the EA reads your trades and never places any.",
    website: "https://instantfunding.com",
    eaDownload: true,
  },
  {
    id: "goat-funded",
    name: "GOAT Funded",
    status: "supported",
    categories: ["prop_firm", "forex"],
    platform: ["MT5"],
    prop_firm: true,
    notes:
      "MT5 EA captures all trades. Journal-only — the EA reads your trades and never executes.",
    website: "https://goatfundedtrader.com",
    eaDownload: true,
  },
  {
    id: "maven-trading",
    name: "Maven Trading",
    status: "supported",
    categories: ["prop_firm", "forex"],
    platform: ["MT5"],
    prop_firm: true,
    notes:
      "Records trades automatically from MT5. On MT4, add your trades manually. Journal-only: the EA reads your trades and never places any.",
    website: "https://maven-trading.com",
    eaDownload: true,
  },
  {
    id: "atlas-funded",
    name: "Atlas Funded",
    status: "supported",
    categories: ["prop_firm", "forex"],
    platform: ["MT5"],
    prop_firm: true,
    notes:
      "Records trades automatically from MT5. On MT4, add your trades manually. Journal-only: the EA reads your trades and never places any.",
    website: "https://atlasfunded.com",
    eaDownload: true,
  },
  {
    id: "blue-guardian",
    name: "Blue Guardian",
    status: "supported",
    categories: ["prop_firm", "forex"],
    platform: ["MT5"],
    prop_firm: true,
    notes:
      "Records trades automatically from MT5. On MT4, add your trades manually. Journal-only: the EA reads your trades and never places any.",
    website: "https://blueguardian.com",
    eaDownload: true,
  },
  {
    id: "funding-pips",
    name: "Funding Pips",
    status: "supported",
    categories: ["prop_firm", "forex"],
    platform: ["MT5"],
    prop_firm: true,
    notes:
      "Records trades automatically from MT5. On MT4, add your trades manually. Journal-only: the EA reads your trades and never places any.",
    website: "https://fundingpips.com",
    eaDownload: true,
  },
  {
    id: "the-funded-trader",
    name: "The Funded Trader",
    status: "supported",
    categories: ["prop_firm", "forex"],
    platform: ["MT5"],
    prop_firm: true,
    notes:
      "Records trades automatically from MT5. On MT4, add your trades manually. Journal-only: the EA reads your trades and never places any.",
    website: "https://thefundedtraderprogram.com",
    eaDownload: true,
  },
  {
    id: "fidelcrest",
    name: "Fidelcrest",
    status: "supported",
    categories: ["prop_firm", "forex"],
    platform: ["MT5"],
    prop_firm: true,
    notes:
      "Records trades automatically from MT5. On MT4, add your trades manually. Journal-only: the EA reads your trades and never places any.",
    website: "https://fidelcrest.com",
    eaDownload: true,
  },
  {
    id: "ofp-funding",
    name: "OFP Funding",
    status: "supported",
    categories: ["prop_firm", "forex"],
    platform: ["MT5"],
    prop_firm: true,
    notes:
      "Records trades automatically from MT5. On MT4, add your trades manually. Journal-only: the EA reads your trades and never places any.",
    website: "https://ofpfunding.com",
    eaDownload: true,
  },

  // ── PARTIAL ────────────────────────────────────────────────────────────────
  {
    id: "oanda",
    name: "OANDA",
    status: "partial",
    categories: ["forex", "stocks"],
    platform: ["MT4"],
    prop_firm: false,
    notes:
      "Automatic recording needs MT5. On MT4 or fxTrade, add your trades manually.",
    website: "https://www.oanda.com",
  },
  {
    id: "ig-markets",
    name: "IG Markets",
    status: "partial",
    categories: ["forex", "stocks", "futures"],
    platform: ["MT4"],
    prop_firm: false,
    notes:
      "Automatic recording needs MT5. On MT4, ProRealTime or IG's own platform, add your trades manually.",
    website: "https://www.ig.com",
  },
  {
    id: "kraken",
    name: "Kraken",
    status: "partial",
    categories: ["crypto"],
    platform: ["REST API"],
    prop_firm: false,
    notes:
      "REST polling is supported (~30s delay). WebSocket integration is on the roadmap for Phase 5.",
    website: "https://www.kraken.com",
  },
  {
    id: "deriv",
    name: "Deriv",
    status: "partial",
    categories: ["forex"],
    platform: ["MT5"],
    prop_firm: false,
    notes:
      "MT4 was deprecated in 2024. Some Deriv account types block EAs — verify your account tier before connecting.",
    website: "https://deriv.com",
    eaDownload: true,
  },
  {
    id: "saxo-bank",
    name: "Saxo Bank",
    status: "partial",
    categories: ["forex", "stocks"],
    platform: ["MT4"],
    prop_firm: false,
    notes:
      "Automatic recording needs MT5. On MT4 or SaxoTraderGO, add your trades manually.",
    website: "https://www.home.saxo",
  },
  {
    id: "cmc-markets",
    name: "CMC Markets",
    status: "partial",
    categories: ["forex", "stocks"],
    platform: ["MT4"],
    prop_firm: false,
    notes:
      "Automatic recording needs MT5. On MT4 or CMC's own platform, add your trades manually.",
    website: "https://www.cmcmarkets.com",
  },
  {
    id: "swissquote",
    name: "Swissquote",
    status: "partial",
    categories: ["forex"],
    platform: ["MT5"],
    prop_firm: false,
    notes:
      "MT5 access is restricted to institutional-tier accounts. On MT4 or the proprietary platform, add your trades manually.",
    website: "https://www.swissquote.com",
    eaDownload: true,
  },
  {
    id: "interactive-brokers",
    name: "Interactive Brokers",
    status: "partial",
    categories: ["forex", "stocks"],
    platform: ["TWS API"],
    prop_firm: false,
    notes:
      "No MT4/MT5 access. TWS API integration is on the Phase 5 roadmap — manual logging for now.",
    website: "https://www.interactivebrokers.com",
  },
  {
    id: "capital-com",
    name: "Capital.com",
    status: "partial",
    categories: ["forex", "crypto"],
    platform: ["MT4"],
    prop_firm: false,
    notes:
      "Automatic recording needs MT5. On MT4 or Capital.com's own platform, add your trades manually.",
    website: "https://capital.com",
  },
  {
    id: "apex-trader-funding",
    name: "Apex Trader Funding",
    status: "partial",
    categories: ["futures", "prop_firm"],
    platform: ["NinjaTrader", "Rithmic"],
    prop_firm: true,
    notes:
      "Futures-only prop firm with no MT4/MT5 — NinjaTrader/Rithmic integration not yet built. Journal manually for now.",
    website: "https://apextraderfunding.com",
  },
  {
    id: "topstep",
    name: "TopStep",
    status: "partial",
    categories: ["futures", "prop_firm"],
    platform: ["NinjaTrader", "Rithmic"],
    prop_firm: true,
    notes:
      "Futures-only prop firm with no MT4/MT5. NinjaTrader/Rithmic integration is not yet built — manual entry for now.",
    website: "https://www.topstep.com",
  },
  {
    id: "the-5ers",
    name: "The 5%ers",
    status: "partial",
    categories: ["prop_firm", "forex"],
    platform: ["MT5"],
    prop_firm: true,
    notes:
      "MT5 EA works but some account types restrict EA access — verify your tier before installing. Journal-only.",
    website: "https://the5ers.com",
    eaDownload: true,
  },

  // ── UNSUPPORTED ────────────────────────────────────────────────────────────
  {
    id: "robinhood",
    name: "Robinhood",
    status: "unsupported",
    categories: ["stocks"],
    platform: ["Proprietary"],
    prop_firm: false,
    notes:
      "No public API and no MT4/MT5. Manual entry only.",
    website: "https://robinhood.com",
  },
  {
    id: "etoro",
    name: "eToro",
    status: "unsupported",
    categories: ["forex", "crypto", "stocks"],
    platform: ["Proprietary"],
    prop_firm: false,
    notes:
      "Closed copy-trading platform with no MT4/MT5 or open API. Manual entry only.",
    website: "https://www.etoro.com",
  },
  {
    id: "trading-212",
    name: "Trading 212",
    status: "unsupported",
    categories: ["stocks", "forex"],
    platform: ["Proprietary"],
    prop_firm: false,
    notes:
      "No MT4/MT5 or public API. Trades have to be logged manually.",
    website: "https://www.trading212.com",
  },
  {
    id: "webull",
    name: "Webull",
    status: "unsupported",
    categories: ["stocks"],
    platform: ["Proprietary"],
    prop_firm: false,
    notes:
      "Proprietary platform with no MT4/MT5 and no public retail API. Manual entry only.",
    website: "https://www.webull.com",
  },
  {
    id: "freetrade",
    name: "Freetrade",
    status: "unsupported",
    categories: ["stocks"],
    platform: ["Proprietary"],
    prop_firm: false,
    notes:
      "UK stocks app with no API or MT4/MT5 access. Manual entry only.",
    website: "https://freetrade.io",
  },
  {
    id: "revolut",
    name: "Revolut",
    status: "unsupported",
    categories: ["forex", "stocks"],
    platform: ["Proprietary"],
    prop_firm: false,
    notes:
      "Proprietary trading feature inside the banking app. No MT4/MT5 or open API.",
    website: "https://www.revolut.com",
  },
  {
    id: "libertex",
    name: "Libertex",
    status: "unsupported",
    categories: ["forex", "crypto"],
    platform: ["Proprietary"],
    prop_firm: false,
    notes:
      "Proprietary platform only — no MT4/MT5 access for retail. Manual entry only.",
    website: "https://libertex.com",
  },
  {
    id: "plus500",
    name: "Plus500",
    status: "unsupported",
    categories: ["forex", "stocks"],
    platform: ["Proprietary"],
    prop_firm: false,
    notes:
      "Proprietary CFD platform with no MT4 and no public API. Manual entry only.",
    website: "https://www.plus500.com",
  },

  // ── INACTIVE ───────────────────────────────────────────────────────────────
  {
    id: "surgetrader",
    name: "SurgeTrader",
    status: "inactive",
    categories: ["prop_firm", "forex"],
    platform: ["MT4", "MT5"],
    prop_firm: true,
    notes:
      "SurgeTrader operations have ceased. Listed here for reference only — no new connections accepted.",
    website: "https://surgetrader.com",
  },
];
