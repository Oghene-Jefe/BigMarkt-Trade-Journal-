import type { Metadata } from "next";
import {
  GuideTitle,
  GuideLead,
  GuideH2,
  GuideCallout,
  GuideNext,
} from "@/components/guide/GuideBlocks";

export const metadata: Metadata = { title: "First-Time Setup" };

export default function OnboardingPage() {
  return (
    <article>
      <GuideTitle>First-Time Setup</GuideTitle>
      <GuideLead>
        One short screen the first time you log in. You can change everything
        later in Profile.
      </GuideLead>

      <GuideH2>Your name and username</GuideH2>
      <p className="text-sm text-white/80">
        Your name is filled in from sign-up, and we suggest a username. Use
        letters, numbers, hyphens or underscores. Your username becomes the
        address of your page if you decide to share it:{" "}
        <code className="rounded bg-black/40 px-1 text-xs">
          journal.bigmarkt.co/@yourname
        </code>
      </p>

      <GuideH2>Then add your first trade</GuideH2>
      <p className="text-sm text-white/80">
        Choose <strong>Add my first trade</strong> to go straight to the trade
        form, or <strong>Look around first</strong> to open your Dashboard.
      </p>

      <GuideCallout tone="tip">
        Your profile starts private. When you&apos;re ready to share it, open
        Me, then Edit profile.
      </GuideCallout>

      <GuideNext href="/guide/log-a-trade" label="Log a Trade" />
    </article>
  );
}
