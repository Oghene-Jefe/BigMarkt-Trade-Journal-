import { describe, expect, it } from "vitest";
import { BROKERS } from "@/lib/brokers";

// The only EA is for MT5. These claims have been wrong before.
describe("broker list", () => {
  it("offers the EA only where MT5 is the platform", () => {
    for (const b of BROKERS.filter((x) => x.eaDownload)) expect(b.platform, b.id).toEqual(["MT5"]);
  });

  it("never marks a broker supported on MT4, cTrader or ThinkTrader", () => {
    for (const b of BROKERS.filter((x) => x.status === "supported")) {
      expect(b.platform.filter((p) => /mt4|ctrader|thinktrader/i.test(p)), b.id).toEqual([]);
    }
  });

  it("tells people on MT4 to add trades manually", () => {
    for (const b of BROKERS.filter((x) => x.platform.includes("MT4") && x.status !== "inactive")) {
      expect(b.notes, b.id).toMatch(/On MT4.*manually/);
      expect(b.status, b.id).toBe("partial");
    }
  });
});
