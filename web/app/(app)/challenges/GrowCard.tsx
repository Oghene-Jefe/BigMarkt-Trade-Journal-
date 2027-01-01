"use client";

import { useActionState, useState } from "react";
import { fmtCash, type ChallengeView, type GrowOutcome, type GrowProgress } from "@/lib/challenges";
import { addGrowResultAction, type ChallengeActionState } from "./actions";
import GrowLevels from "./GrowLevels";

const OUTCOMES: { value: GrowOutcome; label: string }[] = [
  { value: "WIN", label: "Won" },
  { value: "LOSS", label: "Lost" },
  { value: "BE", label: "Break even" },
];

// The level to trade now, and where to enter how it went.
export default function GrowCard({ c, grow }: { c: ChallengeView; grow: GrowProgress }) {
  const { levels, balance, level, risk, aim, results } = grow;
  const recent = results.slice(-5).reverse();
  return (
    <div className="mt-3 space-y-4">
      <GrowNow grow={grow} />

      {/* A fresh form after each result, so nothing carries over by mistake. */}
      <GrowResultForm key={results.length} id={c.id} grow={grow} />

      {recent.length > 0 ? (
        <div>
          <h4 className="text-xs text-muted">Latest results</h4>
          <ul className="mt-1 text-sm">
            {recent.map((r) => (
              <li key={r.id} className="flex items-center gap-3 border-b border-white/10 py-2 last:border-b-0">
                <span className="min-w-0 flex-1 truncate text-white">{r.pair}</span>
                <span className={`tabular-nums ${r.pnl > 0 ? "text-win" : r.pnl < 0 ? "text-loss" : "text-muted"}`}>{r.pnl > 0 ? "+" : ""}{fmtCash(r.pnl)}</span>
                <span className="w-24 text-right text-xs text-muted">{r.from === r.to ? `Level ${r.to}` : `Level ${r.from} → ${r.to}`}</span>
              </li>
            ))}
          </ul>
          <p className="mt-1 text-xs text-muted">Made a mistake? Edit or delete the trade in your Journal and this updates.</p>
        </div>
      ) : null}
      <GrowLevels levels={levels} now={{ level, start: balance, risk, aim }} />
    </div>
  );
}

// Where the challenge stands and the next trade to take.
function GrowNow({ grow }: { grow: GrowProgress }) {
  const { levels, balance, level, risk, aim, nextAt, failAt, message } = grow;
  return (
    <>
      <div>
        <p className="text-sm text-muted">
          <span className="text-lg font-semibold text-white">Level {level}</span> of {levels.length}
        </p>
        <div role="progressbar" aria-label="Levels done" aria-valuemin={0} aria-valuemax={levels.length} aria-valuenow={level - 1} className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-gold" style={{ width: `${((level - 1) / levels.length) * 100}%` }} />
        </div>
      </div>
      {message ? <p role="status" className="border-l-[3px] border-gold pl-3 text-sm text-white">{message}</p> : null}
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <Fact label="Balance" value={fmtCash(balance)} />
        <Fact label="Risk this trade" value={fmtCash(risk)} tone="text-loss" />
        <Fact label="Profit target" value={`+${fmtCash(aim)}`} tone="text-win" />
        <Fact label={level === levels.length ? "Needed to finish" : `Needed for level ${level + 1}`} value={fmtCash(nextAt)} />
        {failAt != null ? <Fact label="Fails at" value={fmtCash(failAt)} /> : null}
      </dl>
    </>
  );
}

function Fact({ label, value, tone = "text-white" }: { label: string; value: string; tone?: string }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className={`mt-0.5 font-semibold tabular-nums ${tone}`}>{value}</dd>
    </div>
  );
}

// `quick` is the short form on the dashboard: the rest appears after picking a result.
export function GrowResultForm({ id, grow, quick }: { id: string; grow: GrowProgress; quick?: boolean }) {
  const { risk, aim, results } = grow;
  const [state, formAction, pending] = useActionState<ChallengeActionState, FormData>(addGrowResultAction, {});
  const [pair, setPair] = useState(results.at(-1)?.pair ?? "");
  const [direction, setDirection] = useState<"BUY" | "SELL" | null>(null);
  const [outcome, setOutcome] = useState<GrowOutcome | null>(null);
  const [amount, setAmount] = useState("");
  const open = !quick || outcome != null;

  const result = (
    <Choice
      label={quick ? "How did the trade go?" : "Result"}
      options={OUTCOMES}
      value={outcome}
      onChange={(o) => {
        if (quick && o === outcome) return setOutcome(null); // tap again to close
        setOutcome(o);
        setAmount(o === "BE" ? "" : (o === "WIN" ? aim : risk).toFixed(2));
      }}
    />
  );

  return (
    <form action={formAction} className={quick ? "space-y-3" : "space-y-3 rounded-md border border-white/10 p-3"}>
      {quick ? result : <h4 className="text-sm font-medium text-white">How did the trade go?</h4>}
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="direction" value={direction ?? ""} />
      <input type="hidden" name="outcome" value={outcome ?? ""} />
      {open ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="mb-1 block text-muted">What did you trade?</span>
            <input name="pair" value={pair} onChange={(e) => setPair(e.target.value)} maxLength={20} autoComplete="off" placeholder="XAUUSD" className="h-11 w-full rounded-md border border-white/10 bg-black/40 px-3 text-base" />
          </label>
          <Choice label="Buy or sell?" options={[{ value: "BUY", label: "Buy" }, { value: "SELL", label: "Sell" }]} value={direction} onChange={setDirection} />
        </div>
      ) : null}
      {quick ? null : result}
      {outcome && outcome !== "BE" ? (
        <label className="block text-sm sm:max-w-xs">
          <span className="mb-1 block text-muted">How much did you {outcome === "WIN" ? "make" : "lose"}? ($)</span>
          <input name="amount" inputMode="decimal" autoComplete="off" value={amount} onChange={(e) => setAmount(e.target.value)} className="h-11 w-full rounded-md border border-white/10 bg-black/40 px-3 text-base" />
          <span className="mt-1 block text-xs text-muted">Change it if your result was different.</span>
        </label>
      ) : null}
      {state.error ? <p role="alert" className="text-sm text-loss">{state.error}</p> : null}
      {open ? (
        <button disabled={pending} className="inline-flex h-11 w-full items-center justify-center rounded-md bg-gold px-6 text-sm font-medium text-black disabled:opacity-50 sm:w-auto">
          {pending ? "Saving…" : "Save result"}
        </button>
      ) : null}
    </form>
  );
}

function Choice<T extends string>({ label, options, value, onChange }: { label: string; options: { value: T; label: string }[]; value: T | null; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="text-sm">
      <span className="mb-1 block text-muted">{label}</span>
      <div className="flex gap-2">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={value === o.value}
            onClick={() => onChange(o.value)}
            className={`h-11 flex-1 rounded-md border font-medium ${value === o.value ? "border-gold text-gold" : "border-white/10 text-muted hover:text-white"}`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
