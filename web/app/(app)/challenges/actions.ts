"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getActiveAccount } from "@/lib/accounts";
import { requireUser } from "@/lib/auth/require-user";
import { growTradeRow, hasLevels, loadChallenges, newChallengeRow, readAmount } from "@/lib/challenges";
import { checkTradeRules } from "@/lib/constitution/check-trade";
import { safeDbError } from "@/lib/db-error";
import { supabaseServer } from "@/lib/supabase/server";

export type ChallengeActionState = { error?: string; ok?: boolean };

const input = z.object({
  kind: z.enum(["grow", "prop", "streak", "rules", "profit"]),
  target: z.string().max(30).transform(readAmount),
  days: z.coerce.number().optional(),
  start: z.string().max(30).transform(readAmount).optional(),
  riskPct: z.string().max(30).transform(readAmount).optional(),
  ratio: z.string().max(30).transform(readAmount).optional(),
  maxLossPct: z.string().max(30).transform(readAmount).optional(),
});

export async function createChallengeAction(_: ChallengeActionState, fd: FormData): Promise<ChallengeActionState> {
  const get = (k: string) => fd.get(k) ?? undefined;
  const parsed = input.safeParse({
    kind: get("kind"), target: get("target"), days: get("days"), start: get("start"), riskPct: get("risk"), ratio: get("ratio"), maxLossPct: get("maxloss"),
  });
  if (!parsed.success) return { error: "Choose a challenge and a target." };

  const user = await requireUser();
  const sb = await supabaseServer();
  const usesAccount = parsed.data.kind === "profit" || hasLevels(parsed.data.kind);
  const accountId = usesAccount ? (await getActiveAccount(sb, user.id)).activeId || null : null;
  const made = newChallengeRow(user.id, { ...parsed.data, accountId });
  if ("error" in made) return { error: made.error };

  const { error } = await sb.from("challenges").insert(made.row);
  if (error) return { error: safeDbError(error, "Couldn't start the challenge.", "challenge_insert") };
  revalidatePath("/challenges");
  revalidatePath("/dashboard");
  return { ok: true };
}

// Saves one result of a challenge with levels as a journal trade linked to it.
export async function addGrowResultAction(_: ChallengeActionState, fd: FormData): Promise<ChallengeActionState> {
  const id = idOf(fd);
  if (!id.success) return { error: "Couldn't find that challenge." };
  const user = await requireUser();
  const sb = await supabaseServer();
  const c = (await loadChallenges(sb, user.id)).challenges.find((x) => x.id === id.data);
  if (!c?.grow || c.progress.state !== "active") return { error: "This challenge isn't running any more. Refresh the page." };

  const text = (k: string) => String(fd.get(k) ?? "").slice(0, 60);
  const made = growTradeRow(
    user.id,
    { id: c.id, accountId: c.broker_account_id ?? ((await getActiveAccount(sb, user.id)).activeId || null) },
    { pair: text("pair"), direction: text("direction"), outcome: text("outcome"), amount: readAmount(text("amount")) },
  );
  if ("error" in made) return { error: made.error };
  const { data: inserted, error } = await sb.from("trades").insert(made.row).select("id").single();
  if (error || !inserted) return { error: safeDbError(error, "Couldn't save the result.", "grow_result_insert") };
  await checkTradeRules(sb, inserted.id, user.id);
  revalidatePath("/challenges");
  revalidatePath("/journal");
  revalidatePath("/dashboard");
  return { ok: true };
}

const idOf = (fd: FormData) => z.string().uuid().safeParse(fd.get("id"));

export async function stopChallengeAction(fd: FormData) {
  const id = idOf(fd);
  if (!id.success) return;
  const user = await requireUser();
  const sb = await supabaseServer();
  await sb.from("challenges").update({ status: "abandoned" }).eq("id", id.data).eq("user_id", user.id);
  revalidatePath("/challenges");
  revalidatePath("/dashboard");
}

export async function deleteChallengeAction(fd: FormData) {
  const id = idOf(fd);
  if (!id.success) return;
  const user = await requireUser();
  const sb = await supabaseServer();
  await sb.from("challenges").delete().eq("id", id.data).eq("user_id", user.id);
  revalidatePath("/challenges");
  revalidatePath("/dashboard");
}
