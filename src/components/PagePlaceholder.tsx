import { cn } from "@/lib/utils";

export function PagePlaceholder({ fullScreen = false }: { fullScreen?: boolean }) {
  return (
    <div role="status" aria-label="Preparing page" className={cn("space-y-4", fullScreen && "mx-auto min-h-screen w-full max-w-6xl px-6 py-12")}>
      <span className="sr-only">Preparing page</span>
      <div aria-hidden="true" className="h-7 w-48 rounded-md bg-muted" />
      <div aria-hidden="true" className="h-32 w-full rounded-md bg-muted/50" />
    </div>
  );
}