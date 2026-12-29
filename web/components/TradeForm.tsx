"use client";

import { useState, useEffect, useMemo, useRef, useActionState, startTransition } from "react";
import type { FormEvent, ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { TradeRow } from "@/lib/types";
import type { TradeActionState } from "@/app/(app)/actions";
import CompressedFileInput from "./CompressedFileInput";
import { findInstrument, ALL_INSTRUMENTS } from "@/lib/pip-values";
import { returnPctFrom } from "@/lib/return-pct";
import { missingAnswers } from "@/lib/trade-form-check";
import { signedPnl, type TradeResult } from "@/lib/signed-pnl";
import { fmtMoney, fmtPct } from "@/lib/format";

export type TradeFormAccount = {
  id: string;
  label: string;
  account_type: "live" | "demo" | "prop_firm";
};

type Props = {
  trade?: TradeRow;
  existingChartUrl?: string | null;
  action: (state: TradeActionState, fd: FormData) => Promise<TradeActionState>;
  submitLabel: string;
  accounts: TradeFormAccount[];
  defaultAccountId: string;
  /** New trades only: balance to pre-fill per account id. */
  accountBalances?: Record<string, number>;
};

const INPUT_CLS = "w-full rounded-md border border-white/10 bg-black/40 px-3 py-2";

const ACCOUNT_TYPE_LABELS: Record<TradeFormAccount["account_type"], string> = {
  live: "live",
  demo: "demo",
  prop_firm: "prop firm",
};

const VISIBILITY_OPTIONS = [
  { value: "private", label: "Only me" },
  { value: "public", label: "Public (shown on my share page)" },
  { value: "exclude", label: "Only me, and leave it out of my stats" },
];

const numText = (n: number | null | undefined) => (n != null ? String(n) : "");

// The four things every trade needs come first; prices and notes are optional
// and stay folded away until asked for (or already filled in).
export default function TradeForm({ trade, existingChartUrl, action, submitLabel, accounts, defaultAccountId, accountBalances }: Props) {
  const [state, formAction, pending] = useActionState<TradeActionState, FormData>(action, {});
  const formRef = useRef<HTMLFormElement>(null);

  // EA-captured and other locked trades have an immutable core — pair, prices,
  // result etc. (the 0047 DB trigger enforces it). The trader can still add
  // CONTEXT: notes, tags, grade, session, emotions, strategy, chart, visibility.
  // readOnly inputs still post their value so schema validation passes; selects
  // and radios can't be readOnly, so those are disabled + a hidden input.
  const locked = trade != null && (trade.capture_source === "ea" || trade.core_fields_locked === true);
  const coreInputCls = INPUT_CLS + (locked ? " cursor-not-allowed opacity-60" : "");

  const [accountId, setAccountId] = useState<string>(
    trade?.broker_account_id ?? defaultAccountId ?? ""
  );

  // Controlled state for fields that drive live calculations. New trades start
  // with no direction or result, so a rushed save can't record a wrong one.
  const [pair, setPair] = useState(trade?.pair ?? "");
  const [direction, setDirection] = useState<"BUY" | "SELL" | "">(trade?.direction ?? (locked ? "BUY" : ""));
  const [result, setResult] = useState<TradeResult | "">(trade?.result ?? (locked ? "WIN" : ""));
  const [amount, setAmount] = useState(trade?.pnl != null ? String(Math.abs(trade.pnl)) : "");
  const [entry, setEntry] = useState(numText(trade?.entry_price));
  const [exitP, setExitP] = useState(numText(trade?.exit_price));
  const [stopLoss, setStopLoss] = useState(numText(trade?.stop_loss));
  const [lotSize, setLotSize] = useState(numText(trade?.lot_size));

  // After a save with something missing, say what, and drop each message as soon
  // as its question is answered.
  const [attempts, setAttempts] = useState(0);
  const [notNumbers, setNotNumbers] = useState<Record<string, string>>({});
  const missing = locked ? {} : missingAnswers({ pair, direction, result, amount });
  const shownMissing = attempts > 0 ? missing : {};
  const fe: Record<string, string | undefined> = { ...state.fieldErrors, ...notNumbers, ...shownMissing };
  const incomplete = Object.keys(shownMissing).length > 0;

  // Until the trader changes the result or amount, a saved trade posts exactly
  // the P&L it already had.
  const [moneyTouched, setMoneyTouched] = useState(false);
  const pnl = trade?.pnl != null && !moneyTouched ? String(trade.pnl) : signedPnl(amount, result);

  // Balance when the trade opened, used for return %. New trades follow the
  // selected account's balance until the trader types their own; saved trades
  // keep what was stored. Locked trades already have theirs, so it's hidden.
  const [typedBalance, setTypedBalance] = useState<string | null>(
    trade ? numText(trade.balance_at_open) : null,
  );
  const balance = typedBalance ?? numText(accountBalances?.[accountId]);
  const returnPct = returnPctFrom(parseFloat(pnl), parseFloat(balance));

  // Only recalculate after the user has interacted — prevents clobbering stored
  // values on edit forms, and avoids React strict-mode double-invocation issues.
  const userInteracted = useRef(false);

  useEffect(() => {
    if (!userInteracted.current) return;
    const e = parseFloat(entry);
    const x = parseFloat(exitP);
    const l = parseFloat(lotSize);
    if (!isNaN(e) && !isNaN(x) && !isNaN(l) && l > 0 && pair.trim() && direction) {
      const instrument = findInstrument(pair);
      if (instrument) {
        const sign = direction === "BUY" ? 1 : -1;
        const signedDiff = (x - e) * instrument.pipFactor;
        const money = +(sign * signedDiff * instrument.pipValue * l).toFixed(2);
        setAmount(String(Math.abs(money)));
        setResult(money > 0 ? "WIN" : money < 0 ? "LOSS" : "BE");
        setMoneyTouched(true);
      }
    }
  }, [entry, exitP, lotSize, direction, pair]);

  // Say why the profit or loss didn't fill itself in.
  const noPipValue =
    !locked && entry !== "" && exitP !== "" && lotSize !== "" && pair.trim() !== "" && !findInstrument(pair);

  const rrValue = useMemo(() => {
    const e = parseFloat(entry);
    const x = parseFloat(exitP);
    const s = parseFloat(stopLoss);
    if (isNaN(e) || isNaN(x) || isNaN(s)) return null;
    const risk = Math.abs(e - s);
    if (risk === 0) return null;
    return +(Math.abs(x - e) / risk).toFixed(2);
  }, [entry, exitP, stopLoss]);

  function touch() {
    userInteracted.current = true;
  }

  function changeAmount(v: string) {
    setMoneyTouched(true);
    // Typing a minus sign still works: it means a loss.
    if (v.startsWith("-")) {
      setResult("LOSS");
      setAmount(v.slice(1));
    } else {
      setAmount(v);
    }
  }

  // Submitting by hand (instead of <form action>) stops React from resetting
  // the form afterwards, which wiped notes and tags whenever a save failed.
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    // Something typed that isn't a number would otherwise be saved as blank.
    const bad: Record<string, string> = {};
    e.currentTarget.querySelectorAll<HTMLInputElement>('input[type="number"]').forEach((el) => {
      if (el.validity.badInput) bad[el.name || "pnl"] = "Enter a number.";
    });
    setNotNumbers(bad);
    if (Object.keys(missing).length > 0 || Object.keys(bad).length > 0) {
      setAttempts((n) => n + 1);
      return;
    }
    setAttempts(0);
    const fd = new FormData(e.currentTarget);
    startTransition(() => formAction(fd));
  }

  // Bring the first problem into view, unfolding its section if need be.
  useEffect(() => {
    formRef.current?.querySelectorAll("[data-field-error]").forEach((el) => {
      const section = el.closest("details");
      if (section) section.open = true;
    });
    formRef.current?.querySelector("[data-field-error]")?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [state, attempts]);

  const hasPrices = trade != null && [trade.entry_price, trade.exit_price, trade.stop_loss, trade.take_profit, trade.lot_size].some((v) => v != null);
  const visibilityOptions =
    trade?.visibility === "followers_only"
      ? [...VISIBILITY_OPTIONS, { value: "followers_only", label: "My followers" }]
      : VISIBILITY_OPTIONS;

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={onSubmit}
      noValidate
      className="mx-auto max-w-2xl space-y-5 rounded-lg bg-panel p-4 sm:p-6"
    >
      {locked ? (
        <div className="rounded-md border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-xs text-blue-200">
          This trade was recorded automatically, so its pair, prices and result can&apos;t be changed.
          You can still add notes, tags and a chart.
        </div>
      ) : null}

      {accounts.length === 0 ? (
        <p className="rounded-md border border-gold/30 bg-gold/5 px-3 py-2 text-sm text-muted">
          You need a trading account first.{" "}
          <Link href="/accounts" className="text-gold hover:underline">Add an account</Link>
        </p>
      ) : null}
      {accounts.length > 1 ? (
        <label className="block text-sm">
          <span className="mb-1 block text-muted">Account</span>
          <select
            name={locked ? undefined : "broker_account_id"}
            required
            value={accountId}
            disabled={locked}
            onChange={(e) => setAccountId(e.target.value)}
            className={`${INPUT_CLS} disabled:opacity-60`}
          >
            {accounts.some((a) => a.id === accountId) ? null : <option value="">Choose an account</option>}
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label} ({ACCOUNT_TYPE_LABELS[a.account_type] ?? a.account_type})
              </option>
            ))}
          </select>
        </label>
      ) : null}
      {accounts.length <= 1 || locked ? <input type="hidden" name="broker_account_id" value={accountId} /> : null}
      <FieldError text={fe.broker_account_id} />

      <label className="block text-sm">
        <span className="mb-1 block text-muted">What did you trade?</span>
        <input
          name="pair"
          required
          maxLength={20}
          readOnly={locked}
          placeholder="EURUSD"
          autoCapitalize="characters"
          autoComplete="off"
          value={pair}
          onChange={(e) => { touch(); setPair(e.target.value); }}
          className={coreInputCls}
          list="pair-suggestions"
        />
        <datalist id="pair-suggestions">
          {ALL_INSTRUMENTS.map((i) => (
            <option key={i.symbol} value={i.symbol.replace("/", "")} />
          ))}
        </datalist>
        <FieldError text={fe.pair} />
      </label>

      <Choice
        label="Buy or sell?"
        name="direction"
        value={direction}
        locked={locked}
        onChange={(v) => { touch(); setDirection(v); }}
        options={[
          { value: "BUY", label: "Buy", activeCls: "border-win/60 bg-win/20 text-win" },
          { value: "SELL", label: "Sell", activeCls: "border-loss/60 bg-loss/20 text-loss" },
        ]}
        error={fe.direction}
      />

      <Choice
        label="How did it end?"
        name="result"
        value={result}
        locked={locked}
        onChange={(v) => { setMoneyTouched(true); setResult(v); }}
        options={[
          { value: "WIN", label: "Win", activeCls: "border-win/60 bg-win/20 text-win" },
          { value: "LOSS", label: "Loss", activeCls: "border-loss/60 bg-loss/20 text-loss" },
          { value: "BE", label: "Break even", activeCls: "border-gold/60 bg-gold/15 text-gold" },
        ]}
        error={fe.result}
      />

      <div className="text-sm">
        <input type="hidden" name="pnl" value={pnl} />
        {result === "BE" && !locked ? null : (
          <label className="block">
            <span className="mb-1 block text-muted">
              {result === "WIN" ? "How much did you make? ($)" : result === "LOSS" ? "How much did you lose? ($)" : "How much? ($)"}
            </span>
            <input
              type="number"
              inputMode="decimal"
              step="any"
              required={!locked}
              readOnly={locked}
              placeholder="0.00"
              value={amount}
              onChange={(e) => changeAmount(e.target.value)}
              className={`${coreInputCls} text-lg ${result === "WIN" ? "text-win" : result === "LOSS" ? "text-loss" : ""}`}
            />
          </label>
        )}
        {!locked && returnPct != null && returnPct !== 0 ? (
          <p className="mt-1 text-xs text-muted">
            That&apos;s <span className="text-white">{fmtPct(returnPct, 2)}</span> of your {fmtMoney(parseFloat(balance))} balance.
          </p>
        ) : null}
        <FieldError text={fe.pnl} />
      </div>

      <FormSection
        title="Prices and lot size"
        hint={locked ? "Recorded automatically" : "Optional. Fill in entry, exit and lot size and we'll work out your profit or loss."}
        defaultOpen={hasPrices}
      >
        <div className="grid grid-cols-2 gap-4">
          <NumberField label="Entry price" name="entry_price" value={entry} readOnly={locked} onChange={(v) => { touch(); setEntry(v); }} error={fe.entry_price} />
          <NumberField label="Exit price" name="exit_price" value={exitP} readOnly={locked} onChange={(v) => { touch(); setExitP(v); }} error={fe.exit_price} />
          <NumberField label="Stop loss" name="stop_loss" value={stopLoss} readOnly={locked} onChange={(v) => { touch(); setStopLoss(v); }} error={fe.stop_loss} />
          <Field label="Take profit" name="take_profit" type="number" step="any" defaultValue={trade?.take_profit ?? ""} error={fe.take_profit} readOnly={locked} />
          <NumberField label="Lot size" name="lot_size" value={lotSize} readOnly={locked} onChange={(v) => { touch(); setLotSize(v); }} error={fe.lot_size} />
          {locked ? null : (
            <NumberField label="Balance at the time ($)" name="balance_at_open" value={balance} onChange={setTypedBalance} error={fe.balance_at_open} />
          )}
        </div>
        {noPipValue ? (
          <p className="text-xs text-gold">We can&apos;t work out the money for this pair, so type your profit or loss above.</p>
        ) : null}
        {rrValue != null ? (
          <p className="text-xs text-muted">
            Risk to reward: <span className="text-white">{rrValue}R</span>
          </p>
        ) : null}
      </FormSection>

      <FormSection
        title="Notes and screenshot"
        hint="Optional. Your reasons, feelings, tags and chart."
        defaultOpen={locked || hasContext(trade) || !!existingChartUrl}
      >
        <TextArea label="Notes (only you see these)" name="notes" rows={4} maxLength={4000} defaultValue={trade?.notes ?? ""} error={fe.notes} />

        <div className="space-y-2">
          <span className="block text-sm text-muted">Chart screenshot</span>
          {existingChartUrl ? (
            <div className="space-y-2">
              <a href={existingChartUrl} target="_blank" rel="noreferrer" className="inline-block">
                {/* eslint-disable-next-line @next/next/no-img-element -- signed Supabase URL, re-issued per render */}
                <img src={existingChartUrl} alt="Current chart" className="max-h-40 rounded-md border border-white/10" />
              </a>
              <label className="flex items-center gap-2 text-xs text-muted">
                <input type="checkbox" name="remove_chart" value="1" />
                Remove current chart on save
              </label>
            </div>
          ) : null}
          <CompressedFileInput
            name="chart"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="block w-full text-sm text-muted file:mr-3 file:rounded-md file:border-0 file:bg-gold/20 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-gold hover:file:bg-gold/30"
          />
          <p className="text-xs text-muted">Only you can see it, unless you make the trade public.</p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Strategy" name="strategy" maxLength={80} defaultValue={trade?.strategy ?? ""} placeholder="Breakout / Reversal" error={fe.strategy} />
          <Field label="How you felt" name="emotions" maxLength={40} defaultValue={trade?.emotions ?? ""} placeholder="Calm / FOMO / Tilt" error={fe.emotions} />
          <Field label="Session" name="session" maxLength={40} defaultValue={trade?.session ?? ""} placeholder="London / NY / Asia" error={fe.session} />
          <Field label="Setup grade" name="setup_grade" maxLength={4} defaultValue={trade?.setup_grade ?? ""} placeholder="A / B / C" error={fe.setup_grade} />
        </div>
        <Field label="Tags (separate with commas)" name="tags" maxLength={400} defaultValue={trade?.tags ?? ""} placeholder="breakout, news" error={fe.tags} />
        <TextArea
          label="Why you took it (public if the trade is public)"
          name="trade_thesis"
          rows={3}
          maxLength={2000}
          defaultValue={trade?.trade_thesis ?? ""}
          error={fe.trade_thesis}
        />
      </FormSection>

      <label className="block text-sm">
        <span className="mb-1 block text-muted">Who can see this trade?</span>
        <select name="visibility" defaultValue={trade?.visibility ?? "private"} className={INPUT_CLS}>
          {visibilityOptions.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <FieldError text={fe.visibility} />
      </label>

      {incomplete || Object.keys(notNumbers).length > 0 ? (
        <p role="alert" className="text-sm text-loss">
          Not saved yet. {Object.values({ ...notNumbers, ...shownMissing }).join(" ")}
        </p>
      ) : state.error ? (
        <p role="alert" className="text-sm text-loss">{state.error}</p>
      ) : null}

      <div className="flex items-center justify-end gap-2 pt-1">
        <Link
          href="/journal"
          className="inline-flex h-11 items-center rounded-md border border-white/15 px-4 text-sm hover:bg-white/5"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={pending || accounts.length === 0}
          className="inline-flex h-11 flex-1 items-center justify-center rounded-md bg-gold px-6 text-sm font-medium text-black disabled:opacity-50 sm:flex-none"
        >
          {pending ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}

function hasContext(trade?: TradeRow): boolean {
  if (!trade) return false;
  return Boolean(
    trade.notes || trade.trade_thesis || trade.tags || trade.session || trade.emotions || trade.strategy || trade.setup_grade,
  );
}

function FieldError({ text }: { text?: string }) {
  return text ? <span data-field-error className="mt-1 block text-xs text-loss">{text}</span> : null;
}

// Big tap targets backed by real radio buttons, so keyboard use and the
// browser's "please choose one" check both work.
function Choice<T extends string>({
  label, name, value, options, onChange, locked, error,
}: {
  label: string;
  name: string;
  value: T | "";
  options: { value: T; label: string; activeCls: string }[];
  onChange: (v: T) => void;
  locked: boolean;
  error?: string;
}) {
  return (
    <fieldset className="text-sm">
      <legend className="mb-1 text-muted">{label}</legend>
      <div className="flex gap-2">
        {options.map((o) => (
          <label
            key={o.value}
            className={`relative flex h-11 flex-1 items-center justify-center rounded-md border font-medium transition-colors focus-within:ring-2 focus-within:ring-gold/70 ${
              value === o.value ? o.activeCls : "border-white/10 bg-black/40 text-muted"
            } ${locked ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:text-white"}`}
          >
            <input
              type="radio"
              name={locked ? undefined : name}
              value={o.value}
              checked={value === o.value}
              disabled={locked}
              required
              onChange={() => onChange(o.value)}
              className="absolute inset-0 h-full w-full cursor-[inherit] opacity-0"
            />
            {o.label}
          </label>
        ))}
      </div>
      {locked ? <input type="hidden" name={name} value={value} /> : null}
      <FieldError text={error} />
    </fieldset>
  );
}

// Folded fields stay in the page, so whatever they hold is still saved.
function FormSection({ title, hint, defaultOpen, children }: {
  title: string; hint: string; defaultOpen: boolean; children: ReactNode;
}) {
  const [initiallyOpen] = useState(defaultOpen);
  return (
    <details open={initiallyOpen} className="group rounded-md border border-white/10">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 hover:bg-white/5 [&::-webkit-details-marker]:hidden">
        <span>
          <span className="block text-sm font-medium text-white">{title}</span>
          <span className="block text-xs text-muted">{hint}</span>
        </span>
        <ChevronRight className="h-4 w-4 shrink-0 text-muted transition-transform group-open:rotate-90" aria-hidden />
      </summary>
      <div className="space-y-4 border-t border-white/10 p-4">{children}</div>
    </details>
  );
}

function NumberField({ label, name, value, onChange, readOnly, error }: {
  label: string; name: string; value: string; onChange: (v: string) => void; readOnly?: boolean; error?: string;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block text-muted">{label}</span>
      <input
        name={name}
        type="number"
        inputMode="decimal"
        step="any"
        readOnly={readOnly}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={INPUT_CLS + (readOnly ? " cursor-not-allowed opacity-60" : "")}
      />
      <FieldError text={error} />
    </label>
  );
}

function Field(props: {
  label: string; name: string; type?: string; step?: string; maxLength?: number;
  placeholder?: string; defaultValue?: string | number | null;
  error?: string; readOnly?: boolean;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block text-muted">{props.label}</span>
      <input
        name={props.name}
        type={props.type ?? "text"}
        step={props.step}
        maxLength={props.maxLength}
        readOnly={props.readOnly}
        placeholder={props.placeholder}
        defaultValue={props.defaultValue ?? ""}
        className={INPUT_CLS + (props.readOnly ? " cursor-not-allowed opacity-60" : "")}
      />
      <FieldError text={props.error} />
    </label>
  );
}

function TextArea(props: {
  label: string; name: string; rows: number; maxLength: number; defaultValue: string; error?: string;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block text-muted">{props.label}</span>
      <textarea
        name={props.name}
        rows={props.rows}
        maxLength={props.maxLength}
        defaultValue={props.defaultValue}
        className={INPUT_CLS}
      />
      <FieldError text={props.error} />
    </label>
  );
}
