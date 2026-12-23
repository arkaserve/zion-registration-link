import { describe, it, expect } from "vitest";
import { US_STATES, stateCode, stateName } from "./states";

describe("US states", () => {
  it("treats the code and the name as the same state", () => {
    for (const value of ["TX", "tx", "Texas", " texas "]) {
      expect(stateCode(value)).toBe("TX");
      expect(stateName(value)).toBe("Texas");
    }
  });

  it("has a unique two-letter code for all 50 states and DC", () => {
    expect(new Set(US_STATES.map((s) => s.code)).size).toBe(51);
    expect(US_STATES.every((s) => s.code.length === 2)).toBe(true);
    expect(stateName("WV")).toBe("West Virginia");
    expect(stateName("DC")).toBe("District of Columbia");
  });

  it("leaves unknown text alone", () => {
    expect(stateCode("Ontario")).toBe("Ontario");
  });
});
