import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { KycGate } from "@/components/KycGate";
import { PagePlaceholder } from "@/components/PagePlaceholder";

const check = vi.hoisted(() => vi.fn());
vi.mock("@/lib/kyc.functions", () => ({ getKycAccess: check }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@tanstack/react-router", () => ({ Link: ({ children, to }: { children: React.ReactNode; to: string }) => <a href={to}>{children}</a> }));
afterEach(() => { cleanup(); vi.resetAllMocks(); });

describe("Fast navigation presentation", () => {
  it("reuses a recent verification result across page visits", async () => {
    check.mockResolvedValue({ verified: true, status: "verified" });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const content = <QueryClientProvider client={client}><KycGate><p>Payment form</p></KycGate></QueryClientProvider>;
    const first = render(content);
    await screen.findByText("Payment form");
    first.unmount();
    render(content);
    expect(screen.getByText("Payment form")).toBeInTheDocument();
    expect(check).toHaveBeenCalledTimes(1);
    client.clear();
  });
  it("does not unlock verification on a failed check", async () => {
    check.mockRejectedValue(new Error("Unavailable"));
    const client = new QueryClient();
    render(<QueryClientProvider client={client}><KycGate><p>Payment form</p></KycGate></QueryClientProvider>);
    await waitFor(() => expect(screen.getByText("Identity verification required")).toBeInTheDocument());
    expect(screen.queryByText("Payment form")).not.toBeInTheDocument();
    client.clear();
  });
  it("uses a stable placeholder rather than visible loading text or fake data", () => {
    render(<PagePlaceholder fullScreen />);
    expect(screen.getByRole("status", { name: "Preparing page" })).toBeInTheDocument();
    expect(screen.queryByText("Loading…")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});