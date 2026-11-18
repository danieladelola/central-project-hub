import { render, screen, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FrozenAccountGate, needsFrozenAccountGate } from "@/components/FrozenAccountGate";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children, ...props }: { to: string; children: React.ReactNode }) => <a href={to} {...props}>{children}</a>,
}));

afterEach(cleanup);

describe("Frozen account page presentation", () => {
  it.each(["/cards", "/send", "/standing-orders", "/local-transfer", "/wire", "/receive", "/send/"])("gates %s", (path) => {
    expect(needsFrozenAccountGate(path)).toBe(true);
  });
  it.each(["/account", "/accounts", "/transactions", "/notifications", "/support-ticket", "/statements"])("leaves %s available", (path) => {
    expect(needsFrozenAccountGate(path)).toBe(false);
  });
  it("blurs and disables frozen content while keeping support available", () => {
    render(<FrozenAccountGate frozen><button>Send payment</button></FrozenAccountGate>);
    const content = screen.getByText("Send payment").parentElement;
    expect(content).toHaveAttribute("inert");
    expect(content).toHaveAttribute("aria-hidden", "true");
    expect(content).toHaveClass("blur-sm", "pointer-events-none");
    expect(screen.getByRole("alert")).toHaveTextContent("Account frozen");
    expect(screen.getByRole("link", { name: "Contact support" })).toHaveAttribute("href", "/support-ticket");
  });
  it("leaves active content unchanged", () => {
    render(<FrozenAccountGate frozen={false}><button>Send payment</button></FrozenAccountGate>);
    expect(screen.getByRole("button", { name: "Send payment" })).toBeEnabled();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});