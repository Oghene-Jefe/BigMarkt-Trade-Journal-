"use client";

import { useState } from "react";
import { fmtCash, growLevels, readAmount, REWARD_RATIOS } from "@/lib/challenges";
import GrowLevels from "./GrowLevels";

const box = "w-full rounded-md border border-white/10 bg-black/40 px-3 py-2 text-base";

// The plan for "Grow my account", with its levels shown before starting.
export default function GrowSetup() {
  const [start, setStart] = useState("");
  const [target, setTarget] = useState("");
  const [risk, setRisk] = useState("");
  const [ratio, setRatio] = useState("2");
  const [own, setOwn] = useState(false);

  const plan = { start: readAmount(start), target: readAmount(target), riskPct: readAmount(risk), ratio: readAmount(ratio) };
  const ready = Object.values(plan).every(Number.isFinite);
  const made = ready ? growLevels(plan) : null;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Amount label="Start with ($)" name="start" value={start} onChange={setStart} placeholder="20" />
        <Amount label="Grow it to ($)" name="target" value={target} onChange={setTarget} placeholder="1000" />
        <Amount label="Risk on each trade (%)" name="risk" value={risk} onChange={setRisk} placeholder="20" />
      </div>
      <fieldset className="text-sm">
        <legend className="mb-1 text-muted">Risk to reward</legend>
        <div className="flex gap-2 sm:max-w-md">
          {[...REWARD_RATIOS, null].map((r) => {
            const on = r === null ? own : !own && ratio === String(r);
            return (
              <button
                key={r ?? "own"}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setOwn(r === null);
                  setRatio(r === null ? "" : String(r));
                }}
                className={`h-11 flex-1 rounded-md border font-medium ${on ? "border-gold text-gold" : "border-white/10 text-muted hover:text-white"}`}
              >
                {r === null ? "Other" : `1:${r}`}
              </button>
            );
          })}
        </div>
        {own ? (
          <label className="mt-3 block sm:max-w-xs">
            <span className="mb-1 block text-muted">Reward for every 1 you risk</span>
            <input name="ratio" inputMode="decimal" value={ratio} onChange={(e) => setRatio(e.target.value)} placeholder="2.5" className={box} />
          </label>
        ) : (
          <input type="hidden" name="ratio" value={ratio} />
        )}
      </fieldset>

      {made && "error" in made ? <p className="text-sm text-loss">{made.error}</p> : null}
      {made && "levels" in made ? (
        <div className="space-y-2 rounded-md border border-white/10 p-3 text-sm">
          <p className="text-white">
            {made.levels.length} {made.levels.length === 1 ? "level" : "levels"} to {fmtCash(plan.target)}. Your first trade risks{" "}
            {fmtCash(made.levels[0]!.risk)} to make {fmtCash(made.levels[0]!.aim)}.
          </p>
          <p className="text-muted">
            Losses happen: five in a row would turn {fmtCash(plan.start)} into about {fmtCash(plan.start * (1 - plan.riskPct / 100) ** 5)}.
          </p>
          <GrowLevels levels={made.levels} />
        </div>
      ) : null}
      <p className="text-xs text-muted">Results are saved to your journal, on the account you have selected now.</p>
    </div>
  );
}

function Amount({ label, name, value, onChange, placeholder }: { label: string; name: string; value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block text-muted">{label}</span>
      <input name={name} inputMode="decimal" autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={box} />
    </label>
  );
}
