import Link from "next/link";
import type { Route } from "next";
import { ChevronRight, Image as ImageIcon, Zap } from "lucide-react";
import type { TradeRow } from "@/lib/types";
import { fmtDate, fmtMoney } from "@/lib/format";
import { groupByMonth, isManualTrade, tradeState } from "@/lib/journal-list";

const RESULT = {
  WIN: { label: "Win", cls: "text-win" },
  LOSS: { label: "Loss", cls: "text-loss" },
  BE: { label: "Break even", cls: "text-muted" },
} as const;

// The simple journal view: one tappable row per trade with only what you need
// to recognise it. Everything else is on the trade's own page.
export default function JournalList({
  trades,
  violationCounts,
}: {
  trades: TradeRow[];
  violationCounts: Record<string, number>;
}) {
  return (
    <div className="space-y-5">
      {groupByMonth(trades).map((group) => (
        <section key={`${group.title}-${group.trades[0]!.id}`}>
          <h2 className="mb-2 text-sm font-medium text-muted">{group.title}</h2>
          <ul className="divide-y divide-white/5 overflow-hidden rounded-lg border border-white/10 bg-panel">
            {group.trades.map((t) => (
              <li key={t.id}>
                <Row t={t} flags={violationCounts[t.id] ?? 0} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Row({ t, flags }: { t: TradeRow; flags: number }) {
  const state = tradeState(t);
  const result = t.result ? RESULT[t.result] : null;
  const pnl = t.pnl ?? 0;
  return (
    <Link
      href={`/journal/${t.id}` as Route}
      className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold/70"
    >
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate font-medium text-white">{t.pair ?? "—"}</span>
          {t.direction ? (
            <span className={`text-xs ${t.direction === "BUY" ? "text-win" : "text-loss"}`}>
              {t.direction === "BUY" ? "Buy" : "Sell"}
            </span>
          ) : null}
        </span>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted">
          <span>{fmtDate(t.created_at)}</span>
          {isManualTrade(t) ? null : (
            <span className="inline-flex items-center gap-1">
              <Zap className="h-3 w-3" aria-hidden />
              {t.trust_badge === "demo" ? "Automatic, demo" : "Automatic"}
            </span>
          )}
          {t.chart_path ? <ImageIcon className="h-3 w-3" aria-label="Has a chart" /> : null}
          {flags > 0 ? (
            <span className="text-amber-300">
              {flags} rule{flags === 1 ? "" : "s"} broken
            </span>
          ) : null}
        </span>
      </span>
      <span className="shrink-0 text-right">
        {state === "closed" ? (
          <>
            <span className={`block font-medium tabular-nums ${pnl > 0 ? "text-win" : pnl < 0 ? "text-loss" : "text-muted"}`}>
              {pnl > 0 ? "+" : ""}{fmtMoney(t.pnl)}
            </span>
            {result ? <span className={`block text-xs ${result.cls}`}>{result.label}</span> : null}
          </>
        ) : (
          <span className={`text-sm font-medium ${state === "open" ? "text-blue-400" : "text-yellow-400"}`}>
            {state === "open" ? "Open now" : "Pending"}
          </span>
        )}
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted" aria-hidden />
    </Link>
  );
}
