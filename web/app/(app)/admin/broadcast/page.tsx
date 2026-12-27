import { AlertTriangle } from "lucide-react";
import { requireAdmin } from "@/lib/admin";
import { emailReady } from "@/lib/email";
import BroadcastForm from "./BroadcastForm";

export const dynamic = "force-dynamic";

export default async function AdminBroadcastPage() {
  await requireAdmin();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-white">
          Broadcast announcement
        </h1>
      </div>

      <div className="flex items-start gap-3 rounded-lg border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-300">
        <AlertTriangle size={16} aria-hidden className="mt-0.5 shrink-0" />
        <p>
          Send it to yourself first, then to all users. Messages can&apos;t be
          recalled. They appear in Notifications on the website and in the app, and
          pop up for people who turned that on.
        </p>
      </div>

      <BroadcastForm emailReady={emailReady()} />
    </div>
  );
}
