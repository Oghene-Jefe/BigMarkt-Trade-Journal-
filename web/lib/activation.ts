// The one thing a new trader should do next, shown on the dashboard.
//
// Typing trades in is the main path for everyone. Connecting MT5 is only
// mentioned to people who already chose automatic recording.
// Pure function: no Supabase/Next imports, so it stays easy to test.

export type NextStep = {
  title: string;
  body: string;
  href: "/journal/new";
  cta: string;
  /** True when the person chose automatic recording but nothing has arrived. */
  offerMt5: boolean;
};

export function getNextStep(input: {
  tradeCount: number;
  journalMode: string | null;
}): NextStep | null {
  if (input.tradeCount > 0) return null;
  return {
    title: "Add your first trade",
    body: "It takes less than a minute. Your profit or loss, win rate and calendar will show up here.",
    href: "/journal/new",
    cta: "Add trade",
    offerMt5: input.journalMode === "automated" || input.journalMode === "hybrid",
  };
}
