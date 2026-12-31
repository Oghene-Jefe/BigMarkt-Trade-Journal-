import ConfirmButton from "@/components/ConfirmButton";
import { PageHeader, StatusPill } from "@/components/ui";
import { requireUser } from "@/lib/auth/require-user";
import { CHALLENGE_KINDS, fmtCash, hasLevels, loadChallenges, type ChallengeState, type ChallengeView } from "@/lib/challenges";
import { fmtDate, fmtMoney } from "@/lib/format";
import { supabaseServer } from "@/lib/supabase/server";
import { deleteChallengeAction, stopChallengeAction } from "./actions";
import GrowCard from "./GrowCard";
import NewChallengeForm from "./NewChallengeForm";

export const dynamic = "force-dynamic";

export default async function ChallengesPage() {
  const user = await requireUser();
  const { challenges, hasRules } = await loadChallenges(await supabaseServer(), user.id);
  const active = challenges.filter((c) => c.progress.state === "active");
  const past = challenges.filter((c) => c.progress.state !== "active");

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="Challenges" description="Set a goal. It updates by itself as you add trades." />

      {active.length > 0 ? (
        <ul className="space-y-3">
          {active.map((c) => <ChallengeCard key={c.id} c={c} />)}
        </ul>
      ) : null}

      <NewChallengeForm running={active.map((c) => c.kind)} hasRules={hasRules} />

      {past.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-sm font-medium text-muted">Past challenges</h2>
          <ul className="space-y-3">
            {past.map((c) => <ChallengeCard key={c.id} c={c} />)}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

const PILL: Record<ChallengeState, { tone: "info" | "ok" | "error" | "neutral"; label: string }> = {
  active: { tone: "info", label: "In progress" },
  done: { tone: "ok", label: "Done" },
  missed: { tone: "error", label: "Not reached" },
  stopped: { tone: "neutral", label: "Stopped" },
};

function ChallengeCard({ c }: { c: ChallengeView }) {
  const { state, value, best, doneOn } = c.progress;
  const active = state === "active";
  const cash = hasLevels(c.kind) ? fmtCash : c.kind === "profit" ? fmtMoney : null;
  const unit = c.kind === "streak" ? "days" : "trades";
  const shown = active ? value : best;
  const from = Number(c.start_amount ?? 0);
  const pct = state === "done" ? 100 : Math.max(0, Math.min(100, ((shown - from) / (c.goal_target - from)) * 100));
  const title = CHALLENGE_KINDS.find((k) => k.kind === c.kind)?.title ?? "Challenge";

  return (
    <li className="rounded-lg border border-white/10 bg-panel p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-medium text-white">{title}</h3>
          <p className="mt-0.5 text-xs text-muted">
            {doneOn ? `Reached ${fmtDate(doneOn)}` : c.end_date ? `${active ? "Ends" : "Ended"} ${fmtDate(c.end_date)}` : `Started ${fmtDate(c.start_date)}`}
            {c.accountLabel ? ` · ${c.accountLabel}` : ""}
          </p>
        </div>
        <StatusPill tone={PILL[state].tone}>{PILL[state].label}</StatusPill>
      </div>

      {active && c.grow ? <GrowCard c={c} grow={c.grow} /> : (
      <>
      <p className="mt-3 text-sm text-muted">
        <span className="text-lg font-semibold text-white">{cash ? cash(shown) : shown}</span>{" "}
        of {cash ? cash(c.goal_target) : `${c.goal_target} ${unit} in a row`}
      </p>
      <div
        role="progressbar"
        aria-label={title}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
        className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"
      >
        <div className={`h-full rounded-full ${state === "done" ? "bg-win" : "bg-gold"}`} style={{ width: `${pct}%` }} />
      </div>
      </>
      )}
      {active && !cash && best > value ? <p className="mt-2 text-xs text-muted">Your best so far: {best} {unit}</p> : null}

      <form action={active ? stopChallengeAction : deleteChallengeAction} className="mt-3 flex justify-end">
        <input type="hidden" name="id" value={c.id} />
        <ConfirmButton
          message={active ? "Stop this challenge?" : "Remove this challenge from your list? Its trades stay in your journal."}
          confirmLabel={active ? "Stop" : "Remove"}
          className="h-9 rounded-md border border-white/10 px-3 text-xs text-muted hover:text-white"
        >
          {active ? "Stop" : "Remove"}
        </ConfirmButton>
      </form>
    </li>
  );
}
