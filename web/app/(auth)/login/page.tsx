"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useActionState } from "react";
import { loginAction, type ActionState } from "../actions";
import Logo from "@/components/ui/Logo";

// Shown when an email link couldn't be used, so the person isn't left guessing.
function LinkErrorNotice() {
  const failed = useSearchParams().get("error") === "link";
  if (!failed) return null;
  return (
    <p className="rounded-md border border-loss/40 px-3 py-2 text-sm text-loss">
      That link couldn&apos;t be used. Email links expire and work only once — ask for a new one.
    </p>
  );
}

export default function LoginPage() {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(loginAction, {});

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <form action={formAction} className="w-full max-w-sm space-y-4 rounded-lg bg-panel p-8">
        <div className="flex justify-center mb-6">
          <Link href="/" aria-label="Back to home">
            <Logo size="lg" />
          </Link>
        </div>
        <h1 className="text-center text-2xl font-semibold text-white">Log in</h1>

        <Suspense fallback={null}>
          <LinkErrorNotice />
        </Suspense>

        <label className="block text-sm">
          <span className="mb-1 block text-muted">Email</span>
          <input name="email" type="email" required autoComplete="email"
            className="w-full rounded-md border border-white/10 bg-black/40 px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/70 focus-visible:ring-offset-2 focus-visible:ring-offset-bg" />
        </label>

        <label className="block text-sm">
          <span className="mb-1 block text-muted">Password</span>
          <input name="password" type="password" required minLength={6} autoComplete="current-password"
            className="w-full rounded-md border border-white/10 bg-black/40 px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/70 focus-visible:ring-offset-2 focus-visible:ring-offset-bg" />
        </label>

        {state.error ? <p className="text-sm text-loss">{state.error}</p> : null}

        <button disabled={pending}
          className="w-full rounded-md bg-gold py-3 text-sm font-medium text-black disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/70 focus-visible:ring-offset-2 focus-visible:ring-offset-bg">
          {pending ? "Signing in…" : "Log in"}
        </button>

        <div className="flex items-center justify-between text-xs text-muted">
          <Link href="/signup" className="hover:text-white">Create account</Link>
          <Link href="/reset" className="hover:text-white">Forgot password?</Link>
        </div>

        <p className="text-center text-xs">
          <Link href="/download" className="text-gold hover:underline">Get the mobile app</Link>
        </p>

        <p className="text-center text-xs">
          <Link href="/" className="text-muted hover:text-white">
            ← Back to home
          </Link>
        </p>
      </form>
    </main>
  );
}
