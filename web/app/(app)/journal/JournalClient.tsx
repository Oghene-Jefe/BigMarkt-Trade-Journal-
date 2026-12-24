"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { List, Newspaper, Plus, Table2 } from "lucide-react";
import type { TradeRow } from "@/lib/types";
import JournalTable from "@/components/JournalTable";
import JournalList from "@/components/journal/JournalList";
import ExportMenu from "@/components/journal/ExportMenu";
import { EmptyState, LinkButton } from "@/components/ui";
import { filterBySource, type SourceFilter } from "@/lib/journal-list";

const VIEW_KEY = "bm_journal_view";

function toLocalDateKey(iso: string): string {
  const d = new Date(iso);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatHuman(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(y!, (m ?? 1) - 1, d ?? 1);
  return dt.toLocaleDateString(undefined, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function JournalClient({
  trades,
  violationCounts = {},
  initialDate,
}: {
  trades: TradeRow[];
  violationCounts?: Record<string, number>;
  initialDate?: string | null;
}) {
  const [selectedDate, setSelectedDate] = useState<string | null>(initialDate ?? null);
  const [source, setSource] = useState<SourceFilter>("all");
  const [tableView, setTableView] = useState(false);
  const router = useRouter();

  // Remember the detailed-table choice on this device.
  useEffect(() => {
    try {
      setTableView(window.localStorage.getItem(VIEW_KEY) === "table");
    } catch {
      // Storage blocked: the simple list is fine.
    }
  }, []);

  function chooseView(table: boolean) {
    setTableView(table);
    try {
      window.localStorage.setItem(VIEW_KEY, table ? "table" : "simple");
    } catch {
      // Not remembered, still applied.
    }
  }

  // Quietly pick up trades the EA sends while the page is open.
  useEffect(() => {
    const refresh = setInterval(() => router.refresh(), 30_000);
    return () => clearInterval(refresh);
  }, [router]);

  // Cancelled orders never became trades, so they're left out everywhere.
  const dayTrades = useMemo(
    () =>
      trades.filter(
        (t) =>
          t.order_status !== "cancelled" &&
          (!selectedDate || (t.created_at && toLocalDateKey(t.created_at) === selectedDate)),
      ),
    [trades, selectedDate],
  );

  const manualCount = filterBySource(dayTrades, "manual").length;
  const autoCount = dayTrades.length - manualCount;
  // Filtering only helps when there are both kinds.
  const showFilter = manualCount > 0 && autoCount > 0;
  const activeSource: SourceFilter = showFilter ? source : "all";
  const visible = filterBySource(dayTrades, activeSource);

  const filters: { value: SourceFilter; label: string; count: number }[] = [
    { value: "all", label: "All", count: dayTrades.length },
    { value: "auto", label: "Automatic", count: autoCount },
    { value: "manual", label: "Manual", count: manualCount },
  ];

  const exportLabel = [
    selectedDate ? formatHuman(selectedDate) : null,
    activeSource === "all" ? null : filters.find((f) => f.value === activeSource)!.label,
  ].filter(Boolean).join(", ");

  return (
    <div className="space-y-4">
      {selectedDate ? (
        <div className="flex items-center justify-between rounded-md border border-gold/30 bg-gold/5 px-3 py-2 text-sm text-gold">
          <span>Showing trades for {formatHuman(selectedDate)}</span>
          <button
            type="button"
            onClick={() => setSelectedDate(null)}
            className="font-medium hover:text-white"
          >
            Show all
          </button>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        {showFilter
          ? filters.map((f) => (
              <button
                key={f.value}
                type="button"
                aria-pressed={f.value === activeSource}
                onClick={() => setSource(f.value)}
                className={`rounded-md border px-3 py-1.5 text-xs font-medium transition ${
                  f.value === activeSource
                    ? "border-gold bg-gold text-black"
                    : "border-white/10 bg-panel text-muted hover:text-white"
                }`}
              >
                {f.label} {f.count}
              </button>
            ))
          : null}
        <div className="ml-auto flex items-center gap-2">
          <Link
            href={"/journal?view=news" as Route}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-panel px-3 py-1.5 text-xs text-muted hover:text-white"
          >
            <Newspaper className="h-3.5 w-3.5" aria-hidden />
            News
          </Link>
          {visible.length > 0 ? <ExportMenu trades={visible} filterLabel={exportLabel} /> : null}
          {visible.length > 0 ? (
            <button
              type="button"
              onClick={() => chooseView(!tableView)}
              className="hidden items-center gap-1.5 rounded-md border border-white/10 bg-panel px-3 py-1.5 text-xs text-muted hover:text-white md:inline-flex"
            >
              {tableView ? <List className="h-3.5 w-3.5" aria-hidden /> : <Table2 className="h-3.5 w-3.5" aria-hidden />}
              {tableView ? "Simple list" : "Detailed table"}
            </button>
          ) : null}
        </div>
      </div>

      {visible.length === 0 ? (
        selectedDate ? (
          <EmptyState title="No trades on this day" description="Choose Show all to see the rest of your journal." />
        ) : (
          <EmptyState
            title="No trades yet"
            description="Add your first trade. It only takes a few seconds."
            action={
              <LinkButton href="/journal/new" icon={<Plus size={14} aria-hidden />}>
                Add trade
              </LinkButton>
            }
          />
        )
      ) : (
        <>
          {/* The table needs a wide screen, so phones always get the list. */}
          <div className={tableView ? "md:hidden" : undefined}>
            <JournalList trades={visible} violationCounts={violationCounts} />
          </div>
          {tableView ? (
            <div className="hidden md:block">
              <JournalTable trades={visible} violationCounts={violationCounts} />
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
