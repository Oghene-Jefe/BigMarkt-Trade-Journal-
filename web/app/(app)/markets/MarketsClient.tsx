"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Plus, X } from "lucide-react";
import { Button, PageHeader } from "@/components/ui";
import { fmtPct } from "@/lib/format";
import { dayChange, findMarket, fmtPrice, MARKET_GROUPS, MAX_WATCHED, searchMarkets, type MarketGroup } from "@/lib/markets";
import type { FeedStatus, Quote } from "@/lib/price-feed";
import { usePriceFeed } from "@/lib/use-price-feed";
import { saveWatchlistAction } from "./actions";

export default function MarketsClient({ initial, canEdit }: { initial: string[]; canEdit: boolean }) {
  const [ids, setIds] = useState(initial);
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(false);
  const [failed, setFailed] = useState(false);
  const { quotes, status } = usePriceFeed(ids);

  // Saves go one after another, so a slow early one can't undo a later one.
  const saved = useRef(initial);
  const queue = useRef(Promise.resolve());
  function change(next: string[]) {
    setIds(next);
    setFailed(false);
    queue.current = queue.current.then(async () => {
      const res = await saveWatchlistAction(next).catch(() => ({ ok: false }));
      if (res.ok) saved.current = next;
      else {
        setIds(saved.current);
        setFailed(true);
      }
    });
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Markets"
        description={<StatusLine status={status} />}
        action={
          canEdit ? (
            <div className="flex gap-2">
              {ids.length > 0 ? (
                <Button type="button" variant="secondary" className="border-white/10" onClick={() => setEditing((v) => !v)}>
                  {editing ? "Done" : "Edit"}
                </Button>
              ) : null}
              <Button type="button" icon={<Plus size={14} aria-hidden />} onClick={() => setAdding(true)}>
                Add
              </Button>
            </div>
          ) : null
        }
      />

      {failed ? <p role="alert" className="mb-3 text-sm text-loss">Your list didn&apos;t save. Check your connection and try again.</p> : null}
      {!canEdit ? <p className="mb-3 text-sm text-muted">We couldn&apos;t load your own list, so here are some popular markets. Refresh to try again.</p> : null}

      {ids.length === 0 ? (
        <div className="rounded-lg border border-white/10 bg-panel p-8 text-center">
          <p className="text-sm text-white">No markets yet</p>
          <p className="mt-1 text-sm text-muted">Tap Add to choose what you want to follow.</p>
        </div>
      ) : (
        <ul className="rounded-lg border border-white/10 bg-panel">
          {ids.map((id) => (
            <MarketRow
              key={id}
              id={id}
              quote={quotes[id]}
              onRemove={editing ? () => change(ids.filter((x) => x !== id)) : undefined}
            />
          ))}
        </ul>
      )}

      <p className="mt-4 text-xs text-muted">
        Prices come from Deriv and can differ slightly from your broker&apos;s. The percentage is the change since yesterday&apos;s close.
      </p>

      {adding ? (
        <AddMarkets
          ids={ids}
          onToggle={(id) => change(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id])}
          onClose={() => setAdding(false)}
        />
      ) : null}
    </div>
  );
}

function StatusLine({ status }: { status: FeedStatus }) {
  const text =
    status === "live" ? "Live prices" : status === "connecting" ? "Getting prices…" : "Prices are out of date. Reconnecting…";
  return (
    <span className="flex items-center gap-1.5" role="status">
      <span aria-hidden className={`h-2 w-2 rounded-full ${status === "live" ? "bg-win" : status === "offline" ? "bg-loss" : "bg-muted"}`} />
      {text}
    </span>
  );
}

function MarketRow({ id, quote, onRemove }: { id: string; quote?: Quote; onRemove?: () => void }) {
  const market = findMarket(id);
  if (!market) return null;
  const change = quote ? dayChange(quote) : null;
  return (
    <li className="flex min-h-[60px] border-b border-white/10 last:border-b-0 items-center gap-3 px-4 py-2.5" data-market={id}>
      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${market.name}`}
          className="-ml-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-loss hover:bg-white/5"
        >
          <X size={18} aria-hidden />
        </button>
      ) : null}
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-white">{market.id}</span>
        <span className="block truncate text-xs text-muted">{market.name}</span>
      </span>
      <span className="text-right tabular-nums">
        <span className="block text-base font-medium text-white">{quote ? fmtPrice(quote.price, market.digits) : "…"}</span>
        <span className={`block text-xs ${change == null || !change ? "text-muted" : change > 0 ? "text-win" : "text-loss"}`}>
          {quote && !quote.open ? <span className="text-muted">Closed · </span> : null}
          {change == null ? "" : fmtPct(change, 2)}
        </span>
      </span>
    </li>
  );
}

function AddMarkets({ ids, onToggle, onClose }: { ids: string[]; onToggle: (id: string) => void; onClose: () => void }) {
  const [text, setText] = useState("");
  const [group, setGroup] = useState<MarketGroup | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const found = searchMarkets(text, group);
  const full = ids.length >= MAX_WATCHED;

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
      aria-label="Add markets"
      className="m-0 h-dvh max-h-none w-full max-w-none bg-panel p-0 text-white backdrop:bg-black/60 sm:m-auto sm:h-[80dvh] sm:max-w-lg sm:rounded-lg sm:border sm:border-white/10"
    >
      <div className="flex h-full flex-col">
        <div className="space-y-3 border-b border-white/10 p-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-medium">Add markets</h2>
            <Button type="button" onClick={() => dialog.current?.close()}>Done</Button>
          </div>
          <input
            type="search"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Search, for example gold or EURUSD"
            aria-label="Search markets"
            className="w-full rounded-md border border-white/10 bg-black/40 px-3 py-2 text-base"
          />
          <div className="flex flex-wrap gap-2">
            {[null, ...MARKET_GROUPS].map((g) => (
              <button
                key={g ?? "All"}
                type="button"
                aria-pressed={group === g}
                onClick={() => setGroup(g)}
                className={`h-9 rounded-md border px-3 text-xs font-medium ${group === g ? "border-gold text-gold" : "border-white/10 text-muted hover:text-white"}`}
              >
                {g ?? "All"}
              </button>
            ))}
          </div>
          {full ? <p className="text-xs text-gold">You&apos;re following {MAX_WATCHED} markets, which is the most you can. Remove one to add another.</p> : null}
        </div>
        <ul className="flex-1 overflow-y-auto">
          {found.map((m) => {
            const on = ids.includes(m.id);
            return (
              <li key={m.id} className="border-b border-white/10">
                <button
                  type="button"
                  aria-pressed={on}
                  disabled={!m.feed || (full && !on)}
                  onClick={() => onToggle(m.id)}
                  className="flex min-h-[56px] w-full items-center gap-3 px-4 py-2 text-left hover:bg-white/5 disabled:opacity-50"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{m.id}</span>
                    <span className="block truncate text-xs text-muted">{m.name}</span>
                  </span>
                  {!m.feed ? <span className="text-xs text-muted">Coming soon</span> : on ? <Check size={18} aria-hidden className="text-gold" /> : <Plus size={18} aria-hidden className="text-muted" />}
                </button>
              </li>
            );
          })}
          {found.length === 0 ? <li className="p-6 text-center text-sm text-muted">Nothing matches &quot;{text}&quot;.</li> : null}
        </ul>
      </div>
    </dialog>
  );
}
