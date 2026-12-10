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
  it("[QP-QUIKSPL-5-1] formatAmount is exported from src/money.js beside the existing helpers", () => {
    expect(typeof formatAmount).toBe("function");
    expect(typeof toMinor).toBe("function");
    expect(typeof fromMinor).toBe("function");
    expect(typeof splitEvenly).toBe("function");
  });

  it("[QP-QUIKSPL-5-2] formats a multi-group amount with the default currency", () => {
    expect(formatAmount(123456)).toBe("1,234.56 INR");
  });

  it("[QP-QUIKSPL-5-3] formats a million-unit amount with a non-default currency", () => {
    expect(formatAmount(100000000, "USD")).toBe("1,000,000.00 USD");
  });

  it("[QP-QUIKSPL-5-4] shows zero and sub-unit amounts with a zero whole part and two decimals", () => {
    expect(formatAmount(0)).toBe("0.00 INR");
    expect(formatAmount(5)).toBe("0.05 INR");
  });

  it("[QP-QUIKSPL-5-5] places the minus sign before the digits of a negative amount", () => {
    expect(formatAmount(-250050, "EUR")).toBe("-2,500.50 EUR");
  });

  it("[QP-QUIKSPL-5-6] keeps the currency code as given, without upper-casing it", () => {
    expect(formatAmount(100, "usd")).toBe("1.00 usd");
  });

  it("[QP-QUIKSPL-5-7] throws the minor error for non-integer amounts", () => {
    for (const value of [12.5, "100", NaN, null, Infinity]) {
      expect(() => formatAmount(value, "INR")).toThrow(new Error("minor must be an integer"));
    }
  });

  it("[QP-QUIKSPL-5-8] throws the currency error when the code is not three letters", () => {
    for (const code of ["US", "USDT", 840, null]) {
      expect(() => formatAmount(100, code)).toThrow(new Error("currency must be a 3-letter code"));
    }
  });
});
