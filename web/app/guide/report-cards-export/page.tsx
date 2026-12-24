import type { Metadata } from "next";
import { GuideTitle, GuideLead, GuideSteps, GuideNext } from "@/components/guide/GuideBlocks";

export const metadata: Metadata = { title: "Report Cards & Export" };

export default function ReportCardsExportPage() {
  return (
    <article>
      <GuideTitle>Report Cards & Export</GuideTitle>
      <GuideLead>Shareable performance summaries and data export.</GuideLead>

      <GuideSteps
        items={[
          <>On <strong>Journal &rarr; Stats</strong>, find the Weekly/Monthly Report Card section</>,
          <>Generate a shareable card for the period</>,
          <>Download or share the card image</>,
          <>To download your trades, go to <strong>Journal &rarr; List &rarr; Export</strong> and choose a spreadsheet (CSV) or PDF</>,
        ]}
      />

      <GuideNext href="/guide/discover" label="Discover" />
    </article>
  );
}
