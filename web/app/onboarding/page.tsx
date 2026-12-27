import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { randomSuffix, usernameFromName } from "@/lib/username";
import ActivityPing from "@/components/activity/ActivityPing";
import SetupForm from "./SetupForm";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await sb
    .from("profiles")
    .select("name, display_name, username")
    .eq("id", user.id)
    .maybeSingle();

  // The name given at sign-up, so nobody types it twice.
  const signupName = (profile?.name ?? "").trim();
  const displayName = profile?.display_name ?? (signupName.includes("@") ? "" : signupName);

  let username: string = profile?.username ?? "";
  if (!username) {
    username = usernameFromName(displayName);
    // Service role: private profiles are hidden from other users, but their
    // usernames are still taken.
    const { data: clash } = await supabaseAdmin()
      .from("profiles")
      .select("id")
      .eq("username", username)
      .neq("id", user.id)
      .maybeSingle();
    if (clash) username = `${username}-${randomSuffix()}`;
  }

  return (
    <>
      <SetupForm initialDisplayName={displayName} initialUsername={username} />
      <ActivityPing />
    </>
  );
}
