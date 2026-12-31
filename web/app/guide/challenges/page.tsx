import type { Metadata } from "next";
import { GuideTitle, GuideLead, GuideSteps, GuideNext } from "@/components/guide/GuideBlocks";

export const metadata: Metadata = { title: "Challenges" };

export default function ChallengesPage() {
  return (
    <article>
      <GuideTitle>Challenges</GuideTitle>
      <GuideLead>
        Set yourself a goal: journal every day, follow your rules, or reach a profit.
      </GuideLead>

      <GuideSteps
        items={[
          <>Go to <strong>Me</strong>, then <strong>Challenges</strong></>,
          <>Pick a challenge and a target, then press <strong>Start challenge</strong></>,
          <>Add your trades as usual. Progress updates by itself, and weekends without a trade don&apos;t break a journaling streak</>,
        ]}
      />

      <GuideNext href="/guide/markets" label="Markets" />
    </article>
  );
}
