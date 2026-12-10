import { describe, it, expect } from "vitest";
import { toMinor, fromMinor, splitEvenly, formatAmount } from "./money.js";

describe("toMinor", () => {
  it("converts a decimal string to integer minor units", () => {
    expect(toMinor("12.50")).toBe(1250);
  });

  it("returns null for a non-numeric value", () => {
    expect(toMinor("abc")).toBe(null);
  });
});

describe("fromMinor", () => {
  it("renders minor units with two decimal places", () => {
    expect(fromMinor(1250)).toBe("12.50");
    expect(fromMinor(5)).toBe("0.05");
  });
});

describe("splitEvenly", () => {
  it("splits an exactly divisible amount", () => {
    expect(splitEvenly(900, 3)).toEqual([300, 300, 300]);
  });

  it("distributes the remainder so the parts sum to the total", () => {
    const parts = splitEvenly(1000, 3);
    expect(parts.reduce((a, b) => a + b, 0)).toBe(1000);
  });
});

describe("formatAmount", () => {
  it("[QP-QPPILOT-2-1] exports formatAmount from src/money.js as a function", () => {
    expect(typeof formatAmount).toBe("function");
  });

  it("[QP-QPPILOT-2-2] pads a sub-unit amount and zero to two decimal places", () => {
    expect(formatAmount(0)).toBe("0.00 INR");
    expect(formatAmount(5)).toBe("0.05 INR");
  });

  it("[QP-QPPILOT-2-3] groups thousands in the whole part for an explicit currency", () => {
    expect(formatAmount(100000000, "USD")).toBe("1,000,000.00 USD");
  });

  it("[QP-QPPILOT-2-4] uses INR when the currency argument is omitted", () => {
    expect(formatAmount(123456)).toBe("1,234.56 INR");
  });

  it("[QP-QPPILOT-2-5] places a leading minus before the digits of a negative amount", () => {
    expect(formatAmount(-250050, "EUR")).toBe("-2,500.50 EUR");
  });

  it("[QP-QPPILOT-2-6] shows the currency code as given without upper-casing it", () => {
    expect(formatAmount(5, "usd")).toBe("0.05 usd");
  });

  it("[QP-QPPILOT-2-7] throws when minor is not an integer", () => {
    for (const value of [12.5, "100", NaN, null]) {
      expect(() => formatAmount(value)).toThrow(new Error("minor must be an integer"));
    }
  });

  it("[QP-QPPILOT-2-8] throws when the currency code is two letters long", () => {
    expect(() => formatAmount(5, "US")).toThrow(new Error("currency must be a 3-letter code"));
  });

  it("[QP-QPPILOT-2-9] throws when the currency code is four letters long", () => {
    expect(() => formatAmount(5, "INRR")).toThrow(new Error("currency must be a 3-letter code"));
  });
});
