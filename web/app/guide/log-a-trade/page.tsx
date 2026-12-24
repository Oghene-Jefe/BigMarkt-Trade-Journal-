import type { Metadata } from "next";
import {
  GuideTitle,
  GuideLead,
  GuideTable,
  GuideCallout,
  GuideSteps,
  GuideRelated,
} from "@/components/guide/GuideBlocks";

export const metadata: Metadata = { title: "Log a Trade" };

export default function LogATradePage() {
  return (
    <article>
      <GuideTitle>Log a Trade</GuideTitle>
      <GuideLead>Manually recording a trade.</GuideLead>

      <GuideSteps
        items={[
          <>Go to <strong>Journal &rarr; Add trade</strong></>,
          <>Type what you traded, choose <strong>Buy</strong> or <strong>Sell</strong>, then <strong>Win</strong>, <strong>Loss</strong> or <strong>Break even</strong></>,
          <>Enter how much you made or lost. You don&apos;t need a minus sign for a loss</>,
          <>If you like, open <strong>Prices and lot size</strong> or <strong>Notes and screenshot</strong> to add more</>,
          <>Click <strong>Save trade</strong></>,
        ]}
      />

      <GuideTable
        headers={["Optional field", "What it does"]}
        rows={[
          ["Entry, exit and lot size", "Works out your profit or loss for you on most pairs"],
          ["Stop loss", "With entry and exit, shows your risk to reward"],
          ["Balance at the time", "Used to work out your return %. Change it if you're adding an older trade"],
          ["Notes", "Private, never shown publicly"],
          ["Chart screenshot", "Private unless the trade is public"],
          ["Setup grade", "Your own rating, such as A, B or C"],
          ["Session, strategy and tags", "Free-form, for your own records"],
          ["How you felt", "Feeds your Psychology Advisor"],
          ["Why you took it", "Your public reason, shown on your profile if the trade is public"],
          ["Who can see this trade?", "Only you, unless you change it"],
        ]}
      />

      <GuideCallout tone="tip">
        Manually logged trades carry a <strong>Manual</strong> trust badge —
        self-reported, fully editable, not counted on the leaderboard.
      </GuideCallout>

      <GuideRelated
        links={[
          { href: "/guide/how-verification-works", label: "How Verification Works" },
          { href: "/guide/trade-visibility", label: "Trade Visibility" },
        ]}
      />
    </article>
  );
}
