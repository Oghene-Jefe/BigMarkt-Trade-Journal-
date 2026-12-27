"use client";

import { useState, useTransition } from "react";
import { broadcastNotificationAction, type FoundUser } from "../actions";
import UserPicker, { personName } from "./UserPicker";

type Target = "me" | "all" | "chosen";

export default function BroadcastForm({ emailReady }: { emailReady: boolean }) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [actionUrl, setActionUrl] = useState("");
  const [target, setTarget] = useState<Target>("me");
  const [chosen, setChosen] = useState<FoundUser[]>([]);
  const [email, setEmail] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    if (
      target !== "me" &&
      !window.confirm(
        `Send this ${email ? "notification and email" : "notification"} to ${target === "all" ? "ALL users" : chosen.map(personName).join(", ")}?`,
      )
    ) {
      return;
    }
    const fd = new FormData();
    fd.set("title", title.trim());
    fd.set("body", body.trim());
    fd.set("action_url", actionUrl.trim());
    fd.set("target", target);
    if (target === "chosen") for (const u of chosen) fd.append("user_id", u.id);
    if (email) fd.set("email", "1");
    startTransition(async () => {
      const res = await broadcastNotificationAction(null, fd);
      setResult(res);
      // Keep the message after a test, ready to send to everyone.
      if (res.ok && target !== "me") {
        setTitle("");
        setBody("");
        setActionUrl("");
        setChosen([]);
        setEmail(false);
        setTarget("me");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <label className="flex flex-col gap-1 text-xs text-muted">
        Title <span className="text-[10px]">({title.length}/100)</span>
        <input
          type="text"
          maxLength={100}
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="rounded-md border border-white/10 bg-bg px-3 py-2 text-sm text-white outline-none focus:border-gold/40"
        />
      </label>

      <label className="flex flex-col gap-1 text-xs text-muted">
        Body <span className="text-[10px]">({body.length}/500)</span>
        <textarea
          maxLength={500}
          rows={4}
          required
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="resize-y rounded-md border border-white/10 bg-bg px-3 py-2 text-sm text-white outline-none focus:border-gold/40"
        />
      </label>

      <fieldset className="space-y-2 text-sm">
        <legend className="text-xs uppercase tracking-wider text-muted">Target</legend>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="radio"
            name="target"
            value="me"
            checked={target === "me"}
            onChange={() => setTarget("me")}
          />
          Just me (test)
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="radio"
            name="target"
            value="all"
            checked={target === "all"}
            onChange={() => setTarget("all")}
          />
          All users
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="radio"
            name="target"
            value="chosen"
            checked={target === "chosen"}
            onChange={() => setTarget("chosen")}
          />
          Choose people
        </label>
        {target === "chosen" ? <UserPicker chosen={chosen} onChange={setChosen} /> : null}
      </fieldset>

      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" className="mt-1" disabled={!emailReady} checked={email} onChange={(e) => setEmail(e.target.checked)} />
        <span>
          Also send as an email
          <span className="block text-xs text-muted">
            {emailReady
              ? "Skips people who unsubscribed or never confirmed their email."
              : "Not set up yet: RESEND_API_KEY is missing in Vercel."}
          </span>
        </span>
      </label>

      <label className="flex flex-col gap-1 text-xs text-muted">
        Link (optional)
        <input
          type="url"
          value={actionUrl}
          onChange={(e) => setActionUrl(e.target.value)}
          placeholder="https://..."
          className="rounded-md border border-white/10 bg-bg px-3 py-1.5 text-sm text-white"
        />
      </label>

      <div className="space-y-1">
        <p className="text-xs uppercase tracking-wider text-muted">Preview</p>
        <div
          className="rounded-lg border p-4"
          style={{
            borderColor: "rgba(212,175,55,0.3)",
            backgroundColor: "#141414",
            color: "#f5f5f5",
          }}
        >
          <p className="text-sm font-medium text-gold">
            {title.trim() || "Title goes here"}
          </p>
          <p className="mt-1 whitespace-pre-wrap text-sm text-muted">
            {body.trim() || "Body goes here."}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <span
          className={`text-xs ${result?.ok ? "text-win" : result ? "text-loss" : "text-muted"}`}
        >
          {result?.message ?? ""}
        </span>
        <button
          type="submit"
          disabled={pending || !title.trim() || !body.trim() || (target === "chosen" && chosen.length === 0)}
          className="rounded-md bg-gold px-5 py-2 text-sm font-medium text-black disabled:opacity-50"
        >
          {pending ? "SENDING…" : target === "me" ? "SEND TEST" : target === "all" ? "SEND TO ALL USERS" : "SEND"}
        </button>
      </div>
    </form>
  );
}
