"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import ChallengeGoal from "@/app/(app)/challenges/ChallengeGoal";
import { GrowResultForm } from "@/app/(app)/challenges/GrowCard";
import { CHALLENGE_KINDS, fmtCash, homeChallenges, type ChallengeView, type GrowProgress } from "@/lib/challenges";
import OpenPositionsPanel from "./OpenPositionsPanel";

// The open positions space on the dashboard. With challenges running it becomes
// cards to swipe through: each challenge with its next trade, then the open
// positions. Matches the mobile app's src/components/HomeSlider.tsx.
export default function HomeSlider({ challenges, accountId }: { challenges: ChallengeView[]; accountId: string | null }) {
  // Challenges seen running here, so one that has just finished says so
  // instead of disappearing.
  const [seen, setSeen] = useState<string[]>([]);
  const shown = homeChallenges(challenges, seen);
  const fresh = shown.filter((c) => !seen.includes(c.id)).map((c) => c.id);
  if (fresh.length > 0) setSeen([...seen, ...fresh]);

  const scroller = useRef<HTMLDivElement>(null);
  const [openCount, setOpenCount] = useState(0);
  const [index, setIndex] = useState(0);
  const [height, setHeight] = useState<number>();
  const now = Math.min(index, shown.length);

  // As tall as the card showing, so a short one leaves no gap below it.
  useEffect(() => {
    const slide = scroller.current?.children[now] as HTMLElement | undefined;
    if (!slide) return;
    const watch = new ResizeObserver(() => setHeight(slide.offsetHeight));
    watch.observe(slide);
    return () => watch.disconnect();
  }, [now, shown.length]);

  if (shown.length === 0) return <OpenPositionsPanel accountId={accountId} />;

  const tabs = [...shown.map((c) => CHALLENGE_KINDS.find((k) => k.kind === c.kind)?.tab ?? "Challenge"), openCount > 0 ? `Open (${openCount})` : "Open"];

  return (
    <section aria-label="Challenges and open positions" className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={i === now}
            onClick={() => scroller.current?.scrollTo({ left: i * scroller.current.clientWidth, behavior: "smooth" })}
            className={`h-11 rounded-md border px-4 text-sm font-medium ${i === now ? "border-gold text-gold" : "border-white/10 text-muted hover:text-white"}`}
          >
            {tab}
          </button>
        ))}
      </div>
      <div
        ref={scroller}
        onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        style={{ height }}
        className="-mx-1.5 flex snap-x snap-mandatory items-start overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {shown.map((c) => (
          <div key={c.id} className="w-full shrink-0 snap-start snap-always px-1.5">
            <ChallengeSlide c={c} />
          </div>
        ))}
        <div className="w-full shrink-0 snap-start snap-always px-1.5">
          <OpenPositionsPanel accountId={accountId} onCount={setOpenCount} />
        </div>
      </div>
    </section>
  );
}

// Only what's needed to take the next trade. The rest is on the Challenges page.
function NextTrade({ grow }: { grow: GrowProgress }) {
  const { level, levels, balance, risk, aim, message } = grow;
  return (
    <>
      <div>
        <div className="flex items-baseline justify-between gap-3 text-sm text-muted">
          <p><span className="font-semibold text-white">Level {level}</span> of {levels.length}</p>
          <p>Balance <span className="font-semibold tabular-nums text-white">{fmtCash(balance)}</span></p>
        </div>
        <div role="progressbar" aria-label="Levels done" aria-valuemin={0} aria-valuemax={levels.length} aria-valuenow={level - 1} className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-gold" style={{ width: `${((level - 1) / levels.length) * 100}%` }} />
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-3">
        <div>
          <dt className="text-sm text-muted">Risk</dt>
          <dd className="text-2xl font-semibold tabular-nums text-loss">{fmtCash(risk)}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Profit target</dt>
          <dd className="text-2xl font-semibold tabular-nums text-win">+{fmtCash(aim)}</dd>
        </div>
      </dl>
      {message ? <p role="status" className="text-sm text-muted">{message}</p> : null}
    </>
  );
}

function ChallengeSlide({ c }: { c: ChallengeView }) {
  const { state } = c.progress;
  return (
    <div className="space-y-4 rounded-lg border border-white/10 bg-panel p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-medium text-white">{CHALLENGE_KINDS.find((k) => k.kind === c.kind)?.title ?? "Challenge"}</h2>
          {c.accountLabel ? <p className="mt-0.5 truncate text-xs text-muted">{c.accountLabel}</p> : null}
        </div>
        <Link href="/challenges" className="-my-2 py-2 text-sm text-gold">Details</Link>
      </div>
      {state === "done" ? <p role="status" className="font-medium text-win">You did it! Challenge complete.</p> : null}
      {state === "missed" ? <p role="status" className="font-medium text-loss">This challenge has ended.</p> : null}
      {state === "active" && c.grow ? (
        <>
          <NextTrade grow={c.grow} />
          <GrowResultForm key={c.grow.results.length} id={c.id} grow={c.grow} quick />
        </>
      ) : (
        <ChallengeGoal c={c} />
      )}
    </div>
  );
}
