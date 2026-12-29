import { describe, expect, it } from "vitest";
import { missingAnswers } from "@/lib/trade-form-check";

const full = { pair: "EURUSD", direction: "BUY", result: "WIN", amount: "50" };

describe("missingAnswers", () => {
  it("is empty when every question is answered", () => {
    expect(missingAnswers(full)).toEqual({});
  });
  it("names a missing result", () => {
    expect(missingAnswers({ ...full, result: "" })).toEqual({ result: "Choose Win, Loss or Break even." });
  });
  it("lists everything on an empty form, in form order", () => {
    expect(Object.keys(missingAnswers({ pair: " ", direction: "", result: "", amount: "" }))).toEqual(["pair", "direction", "result", "pnl"]);
  });
  it("needs no amount for break even", () => {
    expect(missingAnswers({ ...full, result: "BE", amount: "" })).toEqual({});
  });
});
