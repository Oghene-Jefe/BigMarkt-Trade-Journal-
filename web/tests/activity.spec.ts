import { describe, expect, it } from "vitest";
import { countryName, describeDevice, lastSeen, sortBySeen, timeAgo } from "@/lib/activity";

const KIT = "AppleWebKit/537.36 (KHTML, like Gecko)";

describe("describeDevice", () => {
  it.each([
    ["Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1", "iPhone, Safari"],
    ["Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/140.0 Mobile/15E148 Safari/604.1", "iPhone, Chrome"],
    [`Mozilla/5.0 (Linux; Android 10; K) ${KIT} Chrome/159.0.0.0 Mobile Safari/537.36`, "Android, Chrome"],
    [`Mozilla/5.0 (Linux; Android 14; SM-S911B) ${KIT} SamsungBrowser/28.0 Chrome/130.0 Mobile Safari/537.36`, "Android, Samsung Internet"],
    [`Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${KIT} Chrome/159.0.0.0 Safari/537.36 Edg/159.0.0.0`, "Windows, Edge"],
    ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:140.0) Gecko/20100101 Firefox/140.0", "Mac, Firefox"],
    ["node", "Unknown device"],
    [null, "Unknown device"],
  ])("%s", (ua, name) => expect(describeDevice(ua, false)).toBe(name));

  it("names a home screen icon, and always fits the database column", () => {
    expect(describeDevice("Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X)", true)).toBe("iPhone, home screen");
    expect(describeDevice("x".repeat(500), false).length).toBeLessThanOrEqual(40);
  });
});

describe("lastSeen", () => {
  it("takes the later of a visit and a login, or whichever exists", () => {
    const a = "2026-12-26T10:00:00Z", b = "2026-12-27T10:00:00+00:00";
    expect(lastSeen({ last_login: a, last_active: b })).toBe(b);
    expect(lastSeen({ last_login: b, last_active: a })).toBe(b);
    expect(lastSeen({ last_login: a, last_active: null })).toBe(a);
    expect(lastSeen(undefined)).toBeNull();
  });
});

describe("sortBySeen", () => {
  it("uses the later of visit and login, and leaves the never seen last in order", () => {
    const people = ["never1", "login", "visit", "never2", "both"].map((id) => ({ id }));
    const seen = new Map([
      ["login", { last_active: null, last_login: "2026-12-26T10:00:00.123456+00:00" }],
      ["visit", { last_active: "2026-12-27T10:00:00+00:00", last_login: "2026-10-01T10:00:00+00:00" }],
      ["both", { last_active: "2026-12-20T10:00:00+00:00", last_login: "2026-12-27T11:00:00+00:00" }],
      ["never1", { last_active: null, last_login: null }],
    ]);
    expect(sortBySeen(people, seen).map((p) => p.id)).toEqual(["both", "visit", "login", "never1", "never2"]);
  });
});

describe("timeAgo and countryName", () => {
  it("reads plainly", () => {
    const now = Date.parse("2026-12-27T12:00:00Z");
    const ago = (min: number) => timeAgo(new Date(now - min * 60_000).toISOString(), now);
    expect([ago(2), ago(30), ago(90), ago(1500), ago(5000)]).toEqual(["Just now", "30 min ago", "1h ago", "1 day ago", "3 days ago"]);
    expect(timeAgo(null)).toBe("—");
    expect(countryName("NG")).toBe("Nigeria");
    expect(countryName(null)).toBeNull();
    expect(countryName("T1")).toBe("T1");
  });
});
