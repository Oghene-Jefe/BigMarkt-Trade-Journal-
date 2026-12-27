"use client";

import { useEffect, useState } from "react";

type State = "loading" | "hidden" | "needs-icon" | "blocked" | "off" | "on";
const DISMISSED = "bm-push-dismissed";

function keyBytes(key: string): Uint8Array<ArrayBuffer> {
  const raw = atob(key.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

const save = (sub: PushSubscription) =>
  fetch("/api/push", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(sub) });

// Asks to show pop-up notifications on this device. `prompt` is the Home
// version: only while there is something to ask, and it can be put away.
export default function PushToggle({ publicKey, prompt = false }: { publicKey: string; prompt?: boolean }) {
  const [state, setState] = useState<State>("loading");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      if (prompt && localStorage.getItem(DISMISSED)) return setState("hidden");
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        // iPhones only allow this from the home screen icon.
        return setState(/iPhone|iPad/.test(navigator.userAgent) ? "needs-icon" : "hidden");
      }
      if (Notification.permission === "denied") return setState("blocked");
      const sub = await (await navigator.serviceWorker.getRegistration("/"))?.pushManager.getSubscription();
      if (sub && Notification.permission === "granted") {
        setState("on");
        if (!prompt) void save(sub).catch(() => {}); // someone else may have signed in on this phone
      } else setState("off");
    })().catch(() => setState("hidden"));
  }, [prompt]);

  async function turnOn() {
    setBusy(true);
    setError(null);
    try {
      // First, while the tap still counts: iPhones refuse to ask otherwise.
      if ((await Notification.requestPermission()) !== "granted") {
        setState(Notification.permission === "denied" ? "blocked" : "off");
        return;
      }
      await navigator.serviceWorker.register("/sw.js");
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) });
      if (!(await save(sub)).ok) {
        await sub.unsubscribe();
        throw new Error("not saved");
      }
      setState("on");
    } catch {
      setError("Couldn't turn notifications on. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function turnOff() {
    setBusy(true);
    try {
      const sub = await (await navigator.serviceWorker.getRegistration("/"))?.pushManager.getSubscription();
      if (sub) {
        await fetch("/api/push", {
          method: "DELETE",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ endpoint: sub.endpoint }),
        }).catch(() => {});
        await sub.unsubscribe();
      }
      setState("off");
    } finally {
      setBusy(false);
    }
  }

  if (state === "loading" || state === "hidden") return null;
  if (prompt && state !== "off") return null;

  const text = {
    "needs-icon": "To get pop-up notifications on iPhone, add BigMarkt to your home screen (Share, then Add to Home Screen) and open it from there.",
    blocked: "Notifications are blocked for BigMarkt. Allow them in your phone or browser settings.",
    off: "Get a pop-up when BigMarkt sends you a message.",
    on: "Pop-up notifications are on for this device.",
  }[state];

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 bg-panel p-4">
      <div className="min-w-0 flex-1 basis-48">
        <p className="text-sm text-white">{text}</p>
        {error ? <p className="mt-1 text-xs text-loss">{error}</p> : null}
      </div>
      <div className="flex gap-2">
        {prompt ? (
          <button
            type="button"
            onClick={() => {
              localStorage.setItem(DISMISSED, "1");
              setState("hidden");
            }}
            className="rounded-md px-3 py-1.5 text-xs text-muted hover:text-white"
          >
            Not now
          </button>
        ) : null}
        {state === "off" ? (
          <button type="button" disabled={busy} onClick={turnOn} className="rounded-md bg-gold px-4 py-1.5 text-xs font-medium text-black disabled:opacity-50">
            Turn on notifications
          </button>
        ) : state === "on" ? (
          <button type="button" disabled={busy} onClick={turnOff} className="rounded-md border border-white/15 px-4 py-1.5 text-xs text-white hover:bg-white/5 disabled:opacity-50">
            Turn off
          </button>
        ) : null}
      </div>
    </div>
  );
}
