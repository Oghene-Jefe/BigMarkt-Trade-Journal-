"use server";

import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/auth/require-user";
import { callerIp, checkAndLog } from "@/lib/abuse";
import { safeDbError } from "@/lib/db-error";
import {
  onboardingDisplayNameSchema,
  usernameSchema,
} from "@/lib/schemas";

export async function checkUsernameAvailableAction(
  raw: string,
): Promise<{ available: boolean; error?: string }> {
  const parsed = usernameSchema.safeParse(raw);
  if (!parsed.success) {
    return { available: false, error: parsed.error.issues[0]?.message ?? "Invalid username" };
  }

  // Audit H-11: this action deterministically returns { available: false }
  // for taken usernames and previously had no rate-limit gate. Any
  // authenticated session could script it as a wordlist enumerator,
  // pivoting hits to /@<username> for profile harvesting. Cap at 30
  // checks per IP per hour — well above a legitimate onboarding flow's
  // 2–5 blur-checks, low enough to neuter scripted enumeration. Email
  // is omitted so repeat checks from the same user during onboarding
  // don't fire the duplicate-suppression branch.
  const user = await requireUser();
  const ip = await callerIp();
  const admin = supabaseAdmin();
  const gate = await checkAndLog(admin, {
    scope: "username_check",
    ip,
    email: null,
    ipLimit: 30,
    ipWindowSec: 3600,
  });
  if (!gate.ok) {
    // Generic message: don't hint whether the cap was hit or abuse_log
    // is misconfigured. Either way the user should slow down or contact
    // support.
    return { available: false, error: "Please slow down and try again in a few minutes." };
  }

  // Service role: private profiles are hidden from other users by RLS, but
  // their usernames are still taken.
  const { data, error } = await admin
    .from("profiles")
    .select("id")
    .eq("username", parsed.data)
    .neq("id", user.id)
    .maybeSingle();
  if (error) return { available: false, error: "Lookup failed" };
  return { available: !data };
}

// First-time setup: name and username only. New profiles already default to
// private with manual journaling, so neither is asked.
export async function saveSetupAction(
  displayNameRaw: string,
  usernameRaw: string,
  next: "trade" | "dashboard",
): Promise<{ error: string }> {
  const dn = onboardingDisplayNameSchema.safeParse(displayNameRaw);
  if (!dn.success || !dn.data) return { error: "Enter your name (80 characters at most)." };
  const un = usernameSchema.safeParse(usernameRaw);
  if (!un.success) return { error: un.error.issues[0]?.message ?? "Invalid username" };

  const user = await requireUser();
  const sb = await supabaseServer();
  const { error } = await sb
    .from("profiles")
    .update({ display_name: dn.data, username: un.data })
    .eq("id", user.id);
  // The database enforces unique usernames, which also covers two people
  // picking the same one at the same moment.
  if (error?.code === "23505") return { error: "That username is taken. Try another." };
  if (error) return { error: safeDbError(error, "Couldn't save your details. Try again.", "onboarding_setup") };

  redirect(next === "trade" ? "/journal/new" : "/dashboard");
}
