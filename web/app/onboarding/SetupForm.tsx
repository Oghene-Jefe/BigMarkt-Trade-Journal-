"use client";

import { useState, useTransition } from "react";
import Logo from "@/components/ui/Logo";
import { Button } from "@/components/ui/Button";
import { checkUsernameAvailableAction, saveSetupAction } from "./actions";

type UsernameStatus = "idle" | "checking" | "available" | "taken" | "invalid";

const INPUT_CLS =
  "w-full rounded-md border border-white/15 bg-panel px-3 py-3 text-base text-white outline-none focus:border-gold";

export default function SetupForm({
  initialDisplayName,
  initialUsername,
}: {
  initialDisplayName: string;
  initialUsername: string;
}) {
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [username, setUsername] = useState(initialUsername);
  const [status, setStatus] = useState<UsernameStatus>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  async function checkUsername() {
    const v = username.trim();
    if (!v || v === initialUsername) return;
    setStatus("checking");
    setMessage("Checking…");
    const res = await checkUsernameAvailableAction(v);
    if (res.error) {
      setStatus("invalid");
      setMessage(res.error);
    } else {
      setStatus(res.available ? "available" : "taken");
      setMessage(res.available ? "Available" : "Already taken. Try another.");
    }
  }

  function save(next: "trade" | "dashboard") {
    setError(null);
    if (!displayName.trim()) return setError("Enter your name.");
    if (!username.trim()) return setError("Choose a username.");
    startTransition(async () => {
      // Redirects on success, so a result always means something went wrong.
      const res = await saveSetupAction(displayName, username, next);
      if (res?.error) setError(res.error);
    });
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col px-4 py-6">
      <header className="mb-10">
        <Logo size="md" />
      </header>

      <form
        className="space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          save("trade");
        }}
      >
        <div>
          <h1 className="text-2xl font-semibold text-white sm:text-3xl">Welcome to BigMarkt</h1>
          <p className="mt-2 text-sm text-muted">Check your name and username, then add your first trade.</p>
        </div>

        <label className="block">
          <span className="mb-1 block text-sm text-muted">Your name</span>
          <input
            type="text"
            maxLength={80}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            autoComplete="name"
            className={INPUT_CLS}
          />
        </label>

        <div>
          <label className="block">
            <span className="mb-1 block text-sm text-muted">Username</span>
            <input
              type="text"
              maxLength={30}
              value={username}
              onChange={(e) => {
                setUsername(e.target.value.toLowerCase());
                setStatus("idle");
                setMessage(null);
              }}
              onBlur={checkUsername}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              autoComplete="off"
              aria-describedby="username-hint"
              className={INPUT_CLS}
            />
          </label>
          <p
            id="username-hint"
            aria-live="polite"
            className={`mt-1 text-xs ${
              status === "available" ? "text-win" : status === "taken" || status === "invalid" ? "text-loss" : "text-muted"
            }`}
          >
            {message ?? "Letters, numbers, - or _. You can change it later."}
          </p>
        </div>

        <p className="text-sm text-muted">
          Your profile and trades are private. Only you can see them unless you choose to share.
        </p>

        {error ? (
          <p role="alert" className="text-sm text-loss">
            {error}
          </p>
        ) : null}

        <div className="flex flex-col gap-2">
          <Button type="submit" disabled={pending} className="h-12 w-full text-base">
            {pending ? "Saving…" : "Add my first trade"}
          </Button>
          <Button type="button" variant="ghost" disabled={pending} onClick={() => save("dashboard")} className="h-12 w-full">
            Look around first
          </Button>
        </div>
      </form>
    </div>
  );
}
