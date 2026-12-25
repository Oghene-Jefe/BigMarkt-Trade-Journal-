import { describe, expect, it } from "vitest";
import { getNextStep } from "@/lib/activation";
import { usernameSchema } from "@/lib/schemas";
import { usernameFromName } from "@/lib/username";

describe("getNextStep", () => {
  it("sends a new trader to the manual trade form", () => {
    const step = getNextStep({ tradeCount: 0, journalMode: "manual" });
    expect(step?.href).toBe("/journal/new");
    expect(step?.offerMt5).toBe(false);
  });

  it("treats an unset journal mode as manual", () => {
    expect(getNextStep({ tradeCount: 0, journalMode: null })?.offerMt5).toBe(false);
  });

  it("still leads with manual, but offers MT5, for people who chose automatic", () => {
    const step = getNextStep({ tradeCount: 0, journalMode: "automated" });
    expect(step?.href).toBe("/journal/new");
    expect(step?.offerMt5).toBe(true);
  });

  it("disappears after the first trade", () => {
    expect(getNextStep({ tradeCount: 1, journalMode: "manual" })).toBeNull();
    expect(getNextStep({ tradeCount: 1, journalMode: "automated" })).toBeNull();
  });
});

describe("usernameFromName", () => {
  it("builds a readable username from a name", () => {
    expect(usernameFromName("Ada Obi")).toBe("ada-obi");
    expect(usernameFromName("  Zoë  O'Neil ")).toBe("zoe-o-neil");
  });

  it("never uses an email typed as a name", () => {
    expect(usernameFromName("ada.obi@example.com")).toMatch(/^trader-[a-z0-9]{4}$/);
  });

  it("always passes the username rule, even with a suffix added", () => {
    for (const name of ["", "Jo", "李小龙", "---", "A very long name that keeps going and going", "Ada Obi"]) {
      const u = usernameFromName(name);
      expect(usernameSchema.safeParse(u).success).toBe(true);
      expect(usernameSchema.safeParse(`${u}-ab12`).success).toBe(true);
    }
  });
});
