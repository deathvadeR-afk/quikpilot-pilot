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
  it("[QP-QPPILOT-3-1] is exported from src/money.js alongside the existing helpers", () => {
    expect(typeof formatAmount).toBe("function");
  });

  it("[QP-QPPILOT-3-2] defaults the currency to INR when none is given", () => {
    expect(formatAmount(0)).toBe("0.00 INR");
  });

  it("[QP-QPPILOT-3-3] renders a sub-unit amount with two decimal digits", () => {
    expect(formatAmount(5)).toBe("0.05 INR");
  });

  it("[QP-QPPILOT-3-4] groups the whole part of an amount into threes", () => {
    expect(formatAmount(123456)).toBe("1,234.56 INR");
  });

  it("[QP-QPPILOT-3-5] groups millions and shows the given currency code", () => {
    expect(formatAmount(100000000, "USD")).toBe("1,000,000.00 USD");
  });

  it("[QP-QPPILOT-3-6] puts a leading minus before a negative amount", () => {
    expect(formatAmount(-250050, "EUR")).toBe("-2,500.50 EUR");
  });

  it("[QP-QPPILOT-3-7] shows a lower-case currency code exactly as given", () => {
    expect(formatAmount(5, "usd")).toBe("0.05 usd");
  });

  it("[QP-QPPILOT-3-8] rejects a non-integer minor amount of 12.5", () => {
    expect(() => formatAmount(12.5)).toThrow("minor must be an integer");
  });

  it("[QP-QPPILOT-3-9] rejects a string, NaN or null as the minor amount", () => {
    for (const bad of ["100", NaN, null]) {
      expect(() => formatAmount(bad)).toThrow("minor must be an integer");
    }
  });

  it("[QP-QPPILOT-3-10] rejects a currency code shorter than three letters", () => {
    expect(() => formatAmount(5, "US")).toThrow("currency must be a 3-letter code");
  });

  it("[QP-QPPILOT-3-11] rejects a currency code longer than three letters", () => {
    expect(() => formatAmount(5, "INRR")).toThrow("currency must be a 3-letter code");
  });
});
