import type { Metadata } from "next";
import { GuideTitle, GuideLead, GuideH2, GuideSteps, GuideNext } from "@/components/guide/GuideBlocks";

export const metadata: Metadata = { title: "Challenges" };

export default function ChallengesPage() {
  return (
    <article>
      <GuideTitle>Challenges</GuideTitle>
      <GuideLead>
        Grow a small balance level by level, practise a prop firm challenge, journal every day, follow your rules, or reach a profit.
      </GuideLead>

      <GuideSteps
        items={[
          <>Go to <strong>Me</strong>, then <strong>Challenges</strong></>,
          <>Pick a challenge and a target, then press <strong>Start challenge</strong></>,
          <>Running challenges show on your <strong>Home</strong> screen, with your next trade and a place to enter how it went</>,
          <>Add your trades as usual. Progress updates by itself, and weekends without a trade don&apos;t break a journaling streak</>,
        ]}
      />

      <GuideH2>Grow my account</GuideH2>
      <p className="text-sm text-muted">
        Start small and compound your wins, for example from $20 to $1,000, risking 20% on each trade to make twice that.
      </p>
      <GuideSteps
        items={[
          <>Enter your starting amount, target, risk and reward. You see every level before you start</>,
          <>Take the trade with the risk and profit target shown, then enter how it went. It&apos;s saved to your journal too</>,
          <>Reach the target and you move up a level. Win less and you stay. Lose and you go back to the level that matches your balance</>,
        ]}
      />

      <GuideH2>Pass a prop firm challenge</GuideH2>
      <p className="text-sm text-muted">
        Works the same way, but the risk never grows. On a $100,000 account at 1%, every trade risks $1,000. Enter the
        profit target and maximum loss your firm sets. It doesn&apos;t track daily loss limits, so check your firm&apos;s own rules too.
      </p>

      <GuideNext href="/guide/dashboard-analytics" label="Dashboard Analytics" />
    </article>
  );
}
