"use client";

import { useState, useTransition } from "react";
import { sendTestAlertAction } from "../actions";

export default function TestAlertButton() {
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        disabled={pending}
        onClick={() => start(async () => setResult(await sendTestAlertAction()))}
        className="rounded-md bg-gold px-5 py-2 text-sm font-medium text-black disabled:opacity-50"
      >
        Send a test alert
      </button>
      {result ? <span className={`text-sm ${result.ok ? "text-win" : "text-loss"}`}>{result.message}</span> : null}
    </div>
  );
}
