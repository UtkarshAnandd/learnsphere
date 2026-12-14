import { Suspense } from "react";
import { AppShell } from "@/components/AppShell";

function ShellFallback() {
  return (
    <div className="min-h-dvh">
      <div className="h-[106px] border-b-2 border-ink bg-paper" />
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6" aria-busy="true">
        <div className="h-12 w-2/3 animate-pulse rounded-md bg-track" />
        <div className="h-56 animate-pulse rounded-md bg-track" />
      </div>
    </div>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  // Suspense lets the shell read the URL (pathname) without blocking the static prerender.
  return (
    <Suspense fallback={<ShellFallback />}>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
