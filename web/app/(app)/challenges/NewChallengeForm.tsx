"use client";

import Link from "next/link";
import type { Route } from "next";
import { useActionState, useState } from "react";
import { CHALLENGE_KINDS, hasLevels, PROFIT_DAYS, RULES_TARGETS, STREAK_TARGETS, type ChallengeKind } from "@/lib/challenges";
import GrowSetup from "./GrowSetup";
import { createChallengeAction, type ChallengeActionState } from "./actions";

// Pick a challenge, pick a target, start.
export default function NewChallengeForm({ running, hasRules }: { running: ChallengeKind[]; hasRules: boolean }) {
  const [kind, setKind] = useState<ChallengeKind | null>(null);
  const [state, formAction, pending] = useActionState<ChallengeActionState, FormData>(async (prev, fd) => {
    const res = await createChallengeAction(prev, fd);
    if (res.ok) setKind(null);
    return res;
  }, {});
  const needsRules = kind === "rules" && !hasRules;

  return (
    <form action={formAction} className="space-y-4 rounded-lg border border-white/10 bg-panel p-4">
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-white">Start a challenge</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {CHALLENGE_KINDS.map((k) => {
            const busy = running.includes(k.kind);
            return (
              <label
                key={k.kind}
                className={`relative rounded-md border p-3 focus-within:ring-2 focus-within:ring-gold/70 ${
                  kind === k.kind ? "border-gold" : "border-white/10"
                } ${busy ? "opacity-60" : "cursor-pointer hover:border-white/30"}`}
              >
                <input
                  type="radio"
                  name="kind"
                  value={k.kind}
                  checked={kind === k.kind}
                  disabled={busy}
                  onChange={() => setKind(k.kind)}
                  className="absolute inset-0 h-full w-full cursor-[inherit] opacity-0"
                />
                <span className={`block text-sm font-medium ${kind === k.kind ? "text-gold" : "text-white"}`}>{k.title}</span>
                <span className="mt-1 block text-xs text-muted">{busy ? "You're already doing this one." : k.hint}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {needsRules ? (
        <p className="text-sm text-muted">
          You need trading rules first.{" "}
          <Link href={"/constitution" as Route} className="text-gold hover:underline">Set your rules</Link>
        </p>
      ) : null}
      {kind && hasLevels(kind) ? <GrowSetup key={kind} kind={kind} /> : null}
      {kind === "streak" ? <Options key="streak" legend="How many days in a row?" name="target" options={STREAK_TARGETS} /> : null}
      {kind === "rules" && hasRules ? <Options key="rules" legend="How many trades in a row?" name="target" options={RULES_TARGETS} /> : null}
      {kind === "profit" ? (
        <>
          <label className="block text-sm">
            <span className="mb-1 block text-muted">How much do you want to make? ($)</span>
            <input
              name="target"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0.01"
              required
              placeholder="500"
              className="w-full rounded-md border border-white/10 bg-black/40 px-3 py-2 text-base sm:max-w-xs"
            />
          </label>
          <Options legend="How long will you take?" name="days" options={PROFIT_DAYS} />
          <p className="text-xs text-muted">Counts trades on the account you have selected now.</p>
        </>
      ) : null}

      {state.error ? <p role="alert" className="text-sm text-loss">{state.error}</p> : null}
      {kind && !needsRules ? (
        <button
          disabled={pending}
          className="inline-flex h-11 w-full items-center justify-center rounded-md bg-gold px-6 text-sm font-medium text-black disabled:opacity-50 sm:w-auto"
        >
          {pending ? "Starting…" : "Start challenge"}
        </button>
      ) : null}
    </form>
  );
}

function Options({ legend, name, options }: { legend: string; name: string; options: { value: number; label: string }[] }) {
  const [value, setValue] = useState(options[0]!.value);
  return (
    <fieldset className="text-sm">
      <legend className="mb-1 text-muted">{legend}</legend>
      <div className="flex gap-2 sm:max-w-md">
        {options.map((o) => (
          <label
            key={o.value}
            className={`relative flex h-11 flex-1 cursor-pointer items-center justify-center rounded-md border font-medium focus-within:ring-2 focus-within:ring-gold/70 ${
              value === o.value ? "border-gold text-gold" : "border-white/10 text-muted hover:text-white"
            }`}
          >
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={value === o.value}
              onChange={() => setValue(o.value)}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
