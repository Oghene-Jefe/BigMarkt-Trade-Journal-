import { fmtCash, type GrowLevel } from "@/lib/challenges";

export default function GrowLevels({ levels, current }: { levels: GrowLevel[]; current?: number }) {
  return (
    <details>
      <summary className="cursor-pointer py-2 text-sm text-gold">See all {levels.length} levels</summary>
      <div className="max-h-80 overflow-y-auto">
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
            {levels.map((l) => (
              <tr key={l.level} aria-current={l.level === current ? "step" : undefined} className={l.level === current ? "font-medium text-gold" : "text-white"}>
                <td className="py-1.5 text-left">{l.level}{l.level === current ? " (now)" : ""}</td>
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
