import { CHALLENGE_KINDS, fmtCash, hasLevels, type ChallengeView } from "@/lib/challenges";
import { fmtMoney } from "@/lib/format";

// How far along a challenge is: "3 of 10 days in a row" and a bar.
export default function ChallengeGoal({ c }: { c: ChallengeView }) {
  const { state, value, best } = c.progress;
  const cash = hasLevels(c.kind) ? fmtCash : c.kind === "profit" ? fmtMoney : null;
  const shown = state === "active" ? value : best;
  const from = Number(c.start_amount ?? 0);
  const pct = state === "done" ? 100 : Math.max(0, Math.min(100, ((shown - from) / (c.goal_target - from)) * 100));
  return (
    <div>
      <p className="text-sm text-muted">
        <span className="text-lg font-semibold text-white">{cash ? cash(shown) : shown}</span>{" "}
        of {cash ? cash(c.goal_target) : `${c.goal_target} ${c.kind === "streak" ? "days" : "trades"} in a row`}
      </p>
      <div
        role="progressbar"
        aria-label={CHALLENGE_KINDS.find((k) => k.kind === c.kind)?.title}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
        className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"
      >
        <div className={`h-full rounded-full ${state === "done" ? "bg-win" : "bg-gold"}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
