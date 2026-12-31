import { fmtCash, type GrowLevel } from "@/lib/challenges";

// Each level from its start, except the current one, which shows the real
// balance with its risk and target.
export default function GrowLevels({ levels, now }: { levels: GrowLevel[]; now?: Pick<GrowLevel, "level" | "start" | "risk" | "aim"> }) {
  return (
    <details>
      <summary className="cursor-pointer py-2 text-sm text-gold">See all {levels.length} levels</summary>
      <div className="max-h-80 overflow-y-auto pr-3">
        <table className="w-full text-right text-xs tabular-nums sm:text-sm">
          <thead className="text-muted">
            <tr>
              <th scope="col" className="py-1.5 text-left font-normal">Level</th>
              <th scope="col" className="font-normal">Balance</th>
              <th scope="col" className="font-normal">Risk</th>
              <th scope="col" className="font-normal">Target</th>
            </tr>
          </thead>
          <tbody>
            {levels.map((plan) => (plan.level === now?.level ? now : plan)).map((l) => (
              <tr key={l.level} aria-current={l === now ? "step" : undefined} className={l === now ? "font-medium text-gold" : "text-white"}>
                <td className="py-1.5 text-left">{l.level}{l === now ? " (now)" : ""}</td>
                <td>{fmtCash(l.start)}</td>
                <td>{fmtCash(l.risk)}</td>
                <td>+{fmtCash(l.aim)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
