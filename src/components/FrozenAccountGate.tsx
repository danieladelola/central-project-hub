import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { LockKeyhole, Headphones } from "lucide-react";
import { Button } from "@/components/ui/button";

const frozenPages = new Set(["/cards", "/send", "/standing-orders", "/local-transfer", "/wire", "/receive"]);

export function needsFrozenAccountGate(pathname: string) {
  return frozenPages.has(pathname.replace(/\/+$/, ""));
}

export function FrozenAccountGate({ frozen, children }: { frozen: boolean; children: ReactNode }) {
  if (!frozen) return <>{children}</>;

  return (
    <section className="relative isolate min-h-80">
      <div inert aria-hidden="true" className="pointer-events-none select-none blur-sm opacity-50">
        {children}
      </div>
      <div className="absolute inset-0 z-10 flex items-start justify-center bg-background/40 px-4 pt-12 sm:pt-16">
        <div role="alert" className="w-full max-w-sm rounded-lg border bg-background p-6 text-center shadow-lg sm:p-8">
          <LockKeyhole className="mx-auto size-8 text-destructive" aria-hidden="true" />
          <h2 className="mt-4 font-sans text-2xl font-semibold">Account frozen</h2>
          <p className="mt-2 text-sm text-muted-foreground">Your account has been frozen. Please contact support.</p>
          <Button asChild className="mt-6 min-h-11"><Link to="/support-ticket"><Headphones className="size-4" /> Contact support</Link></Button>
        </div>
      </div>
    </section>
  );
}