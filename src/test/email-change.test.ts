import { describe, expect, it } from "vitest";
import { checkNewEmail } from "@/lib/email-change";

describe("email change rules", () => {
  it("accepts a different valid address and lowercases it", () => {
    expect(checkNewEmail("old@bank.com", "  New@Bank.com ")).toEqual({ ok: true, email: "new@bank.com" });
  });
  it("rejects the current address, ignoring case", () => {
    expect(checkNewEmail("old@bank.com", "OLD@bank.com").ok).toBe(false);
  });
  it("rejects an invalid address", () => {
    expect(checkNewEmail("old@bank.com", "not-an-email").ok).toBe(false);
  });
});
