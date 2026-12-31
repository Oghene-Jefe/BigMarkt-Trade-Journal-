import type { Metadata } from "next";
import { GuideTitle, GuideLead, GuideSteps, GuideNext } from "@/components/guide/GuideBlocks";

export const metadata: Metadata = { title: "Markets" };

export default function MarketsGuidePage() {
  return (
    <article>
      <GuideTitle>Markets</GuideTitle>
      <GuideLead>
        Follow live prices for the markets you trade. Prices come from Deriv and can differ slightly from your broker&apos;s.
      </GuideLead>

      <GuideSteps
        items={[
          <>Open <strong>Markets</strong> from the menu</>,
          <>Press <strong>Add</strong> and pick the markets you want, such as gold, EURUSD or V75</>,
          <>Press <strong>Edit</strong> to remove one. Your list is the same on the website and in the app</>,
        ]}
      />

      <GuideNext href="/guide/dashboard-analytics" label="Dashboard Analytics" />
    </article>
  );
}
