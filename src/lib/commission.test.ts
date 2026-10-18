import { describe, it, expect } from "vitest";
import { calcCommission } from "./commission";

describe("commission", () => {
  it("KES 1,000 sale at 5% gives KES 50 commission and KES 950 creator share", () => {
    expect(calcCommission(1000, 5)).toEqual({ gross: 1000, commission: 50, creatorShare: 950 });
  });
});
