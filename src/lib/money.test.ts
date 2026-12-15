import { describe, it, expect } from "vitest";
import { etb, formatEtbAmount } from "./money";

describe("money formatting", () => {
  it("formats cents as a grouped amount with two decimals", () => {
    expect(formatEtbAmount(123450)).toBe("1,234.50");
    expect(formatEtbAmount(0)).toBe("0.00");
    expect(formatEtbAmount(5)).toBe("0.05");
    expect(formatEtbAmount(-2500)).toBe("-25.00");
  });

  it("treats non-finite input as zero", () => {
    expect(formatEtbAmount(Number.NaN)).toBe("0.00");
  });

  it("prefixes the currency label", () => {
    expect(etb(123450)).toBe("ETB 1,234.50");
  });
});
