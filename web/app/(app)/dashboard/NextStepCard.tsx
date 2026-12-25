import Link from "next/link";
import { LinkButton } from "@/components/ui/Button";
import type { NextStep } from "@/lib/activation";

export default function NextStepCard({ step }: { step: NextStep }) {
  return (
    <section className="rounded-lg border border-gold/40 bg-panel p-5">
      <h2 className="text-lg font-semibold text-white">{step.title}</h2>
      <p className="mt-1 text-sm text-muted">{step.body}</p>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
        <LinkButton href={step.href}>{step.cta}</LinkButton>
        {step.offerMt5 ? (
          <Link href="/ea-setup" className="text-sm text-gold hover:underline">
            Finish connecting MT5
          </Link>
        ) : null}
      </div>
    </section>
  );
}
