import Link from "next/link";
import type { Metadata } from "next";
import { Download } from "lucide-react";
import Logo from "@/components/ui/Logo";
import { ANDROID_APK_URL } from "@/lib/mobile-app";
import OpenFromHomeScreen from "./OpenFromHomeScreen";

const DESCRIPTION =
  "Get the BigMarkt app for Android, or add BigMarkt to your iPhone home screen. Same account, same trades.";

export const metadata: Metadata = {
  title: "Get the app",
  description: DESCRIPTION,
  alternates: { canonical: "/download" },
  openGraph: { title: "Get the BigMarkt app", description: DESCRIPTION, url: "/download", type: "website" },
};

export default function DownloadPage() {
  return (
    <main className="min-h-screen bg-bg px-4 py-12 text-white">
      <OpenFromHomeScreen />
      <div className="mx-auto max-w-md">
        <Link href="/" aria-label="Back to home" className="flex justify-center">
          <Logo size="lg" />
        </Link>
        <h1 className="mt-8 text-center text-2xl font-semibold">Get the app</h1>
        <p className="mt-2 text-center text-sm text-muted">
          Use the same email and password as the website. Your trades are the same in both.
        </p>

        <section className="mt-8 rounded-lg border border-white/10 bg-panel p-5">
          <h2 className="font-semibold">Android</h2>
          <a
            href={ANDROID_APK_URL}
            className="mt-4 flex min-h-[48px] items-center justify-center gap-2 rounded-md bg-gold px-6 py-3 text-sm font-medium text-black hover:bg-gold/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/70 focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
          >
            <Download size={18} aria-hidden />
            Download for Android
          </a>
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-muted">
            <li>On your phone, tap the button above, then open the downloaded file.</li>
            <li>
              Your phone may ask you to allow installs from your browser, because the app isn&apos;t on
              Google Play yet. Allow it, then tap <strong className="text-white">Install</strong>.
            </li>
            <li>Open BigMarkt and log in.</li>
          </ol>
          <p className="mt-4 text-xs text-muted">
            On a computer? Open <span className="text-white">journal.bigmarkt.co/download</span> on your
            phone. Only install the app from this page.
          </p>
        </section>

        <section className="mt-4 rounded-lg border border-white/10 bg-panel p-5">
          <h2 className="font-semibold">iPhone</h2>
          <p className="mt-2 text-sm text-muted">
            There&apos;s no iPhone app to download yet. You can put the website on your home screen instead:
          </p>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-muted">
            <li>Open journal.bigmarkt.co in Safari.</li>
            <li>
              Tap <strong className="text-white">Share</strong>, then{" "}
              <strong className="text-white">Add to Home Screen</strong>.
            </li>
            <li>
              Open BigMarkt from your home screen and log in. The icon keeps its own login, separate from
              Safari, so you may need to do this once.
            </li>
          </ol>
        </section>

        <p className="mt-8 text-center text-sm">
          <Link href="/login" className="text-gold hover:underline">
            Continue on the website
          </Link>
        </p>
      </div>
    </main>
  );
}
