"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getActiveAccount } from "@/lib/accounts";
import { requireUser } from "@/lib/auth/require-user";
import { newChallengeRow } from "@/lib/challenges";
import { safeDbError } from "@/lib/db-error";
import { supabaseServer } from "@/lib/supabase/server";

export type ChallengeActionState = { error?: string; ok?: boolean };

const input = z.object({
  kind: z.enum(["streak", "rules", "profit"]),
  target: z.coerce.number(),
  days: z.coerce.number().optional(),
});

export async function createChallengeAction(_: ChallengeActionState, fd: FormData): Promise<ChallengeActionState> {
  const parsed = input.safeParse({ kind: fd.get("kind"), target: fd.get("target"), days: fd.get("days") ?? undefined });
  if (!parsed.success) return { error: "Choose a challenge and a target." };

  const user = await requireUser();
  const sb = await supabaseServer();
  const accountId = parsed.data.kind === "profit" ? (await getActiveAccount(sb, user.id)).activeId || null : null;
  const made = newChallengeRow(user.id, { ...parsed.data, accountId });
  if ("error" in made) return { error: made.error };

  const { error } = await sb.from("challenges").insert(made.row);
  if (error) return { error: safeDbError(error, "Couldn't start the challenge.", "challenge_insert") };
  revalidatePath("/challenges");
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
}

export async function deleteChallengeAction(fd: FormData) {
  const id = idOf(fd);
  if (!id.success) return;
  const user = await requireUser();
  const sb = await supabaseServer();
  await sb.from("challenges").delete().eq("id", id.data).eq("user_id", user.id);
  revalidatePath("/challenges");
}
