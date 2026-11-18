import { afterEach, describe, expect, it } from "vitest";
import { cc, formatMinor, minorToDecimal, setSiteCurrency, toBaseMinor, toDisplayMinor } from "@/lib/money";
import { SETTINGS_SCHEMA } from "@/lib/settings-schema";

afterEach(() => setSiteCurrency("USD"));

describe("site-wide currency chosen by admin", () => {
  it("shows US dollars unchanged by default", () => {
    expect(formatMinor("100000", "USD")).toBe("$1,000.00");
  });

  it("converts balances to euros at the admin rate", () => {
    setSiteCurrency("EUR", 0.92);
    expect(formatMinor("100000", "USD")).toBe("€920.00");
    expect(cc("USD")).toBe("EUR");
  });

  it("converts balances to pounds at the admin rate", () => {
    setSiteCurrency("GBP", 0.79);
    expect(formatMinor("100000", "USD")).toBe("£790.00");
    expect(minorToDecimal("100000")).toBe("790.00");
  });

  it("turns an amount typed in euros back into the stored dollar amount", () => {
    setSiteCurrency("EUR", 0.92);
    expect(toBaseMinor(92000n)).toBe(100000n);
  });

  it("round-trips every typed euro cent back to the same displayed amount", () => {
    setSiteCurrency("EUR", 0.9214);
    for (let d = 1n; d < 5000n; d += 7n) expect(toDisplayMinor(toBaseMinor(d))).toBe(d);
  });

  it("ignores the rate when the site currency is US dollars", () => {
    setSiteCurrency("USD", 0.5);
    expect(formatMinor("100000", "USD")).toBe("$1,000.00");
  });

  it("only offers US dollar, euro and pound in settings", () => {
    const g = SETTINGS_SCHEMA.general;
    expect(g.safeParse({ currency: "EUR", exchangeRate: 0.92 }).success).toBe(true);
    expect(g.safeParse({ currency: "GBP", exchangeRate: 0.79 }).success).toBe(true);
    expect(g.safeParse({ currency: "JPY" }).success).toBe(false);
    expect(g.safeParse({ currency: "EUR", exchangeRate: 0 }).success).toBe(false);
  });
});

describe("account names follow site currency", () => {
  it("renames default US Dollar accounts when site is EUR or GBP, and back", async () => {
    const m = await import("@/lib/money");
    m.setSiteCurrency("EUR", 0.92);
    expect(m.accountDisplayName("US Dollar Checking")).toBe("Euro Checking");
    m.setSiteCurrency("GBP", 0.79);
    expect(m.accountDisplayName("Euro Savings")).toBe("British Pound Savings");
    m.setSiteCurrency("USD", 1);
    expect(m.accountDisplayName("British Pound Checking")).toBe("US Dollar Checking");
    expect(m.accountDisplayName("Holiday fund")).toBe("Holiday fund");
  });
});
