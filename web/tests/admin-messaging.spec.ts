import { describe, expect, it } from "vitest";
import { alertLine, summaryText, type Alert } from "@/lib/admin-alerts";
import { announcementEmail } from "@/lib/announcement-email";
import { isPushEndpoint } from "@/lib/push-endpoint";
import { userSearchFilter } from "@/lib/user-search";

describe("telegram alerts", () => {
  const a = (o: Partial<Alert>): Alert => ({ id: 1, kind: "signup", ref_id: null, username: null, display_name: null, ...o });
  it("shows only the username, with no IDs", () => {
    expect(alertLine(a({ kind: "support", ref_id: "c1", username: "ada", display_name: "Ada" }))).toBe(
      "💬 Support message from ada\nhttps://journal.bigmarkt.co/admin/support",
    );
    expect(alertLine(a({ display_name: "Ada Obi" }))).toContain("New sign-up: someone with no username yet");
    expect(alertLine(a({ kind: "account_deleted" }))).toBe("🗑️ Someone deleted their account");
  });
  it("summarises the day", () => {
    expect(summaryText("2026-12-26", { active: 4, signups: 1, trades: 7, openSupport: 2 })).toContain("Active people: 4\nNew sign-ups: 1\nTrades added: 7");
  });
});

describe("announcement email", () => {
  it("escapes what the admin typed and always has the unsubscribe link", () => {
    const e = announcementEmail({ title: "<b>Hi</b>", body: "a & b\n<script>x</script>", link: 'https://x.co/"onclick=' }, "https://u.co/?t=1");
    expect(e.html).not.toMatch(/<script>|<b>Hi|"onclick/);
    expect(e.html).toContain("https://u.co/?t=1");
    expect(e.text).toContain("Unsubscribe: https://u.co/?t=1");
  });
});

describe("push endpoints", () => {
  it("accepts only the browsers' own services", () => {
    for (const ok of ["https://fcm.googleapis.com/fcm/send/x", "https://web.push.apple.com/x", "https://updates.push.services.mozilla.com/wpush/v2/x", "https://wns2-par02p.notify.windows.com/w/?token=x"])
      expect(isPushEndpoint(ok)).toBe(true);
    for (const bad of ["http://fcm.googleapis.com/x", "https://evil.co/fcm.googleapis.com", "https://fcm.googleapis.com.evil.co/", "https://fcm.googleapis.com:8443/", "https://a@web.push.apple.com/", "https://169.254.169.254/", "x"])
      expect(isPushEndpoint(bad)).toBe(false);
  });
});

describe("userSearchFilter", () => {
  it("can't be used to add filters", () => {
    expect(userSearchFilter("foo,is_banned.eq.false")).not.toMatch(/,is_banned|\.eq\./);
    expect(userSearchFilter("%(),*")).toBeNull();
    expect(userSearchFilter(" ada ")).toContain("username.ilike.%ada%");
  });
});
