"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useApp } from "./AppProvider";
import { Icon, Skeleton } from "./ui";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: "home" as const },
  { href: "/courses", label: "Courses", icon: "book" as const },
  { href: "/upload", label: "Upload", icon: "upload" as const },
  { href: "/progress", label: "Progress", icon: "chart" as const },
  { href: "/studio", label: "Tutor Studio", icon: "studio" as const },
];

function subscribeTheme(cb: () => void) {
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => obs.disconnect();
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { ready, user, logout, mode } = useApp();
  const router = useRouter();
  const path = usePathname();
  const dark = useSyncExternalStore(subscribeTheme, () => document.documentElement.classList.contains("dark"), () => false);
  const [q, setQ] = useState("");
  useEffect(() => {
    if (ready && !user) router.replace(`/login?next=${encodeURIComponent(path)}`);
  }, [ready, user, router, path]);

  function toggleTheme() {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("ls:theme", next ? "dark" : "light");
    } catch {}
  }

  const nav = user?.role === "tutor" ? NAV : NAV.filter((n) => n.href !== "/studio");

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b-2 border-ink bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
          <Link href="/dashboard" className="font-display text-2xl font-bold tracking-tight">
            Learn<span className="mark">Sphere</span>
          </Link>

          <form
            role="search"
            className="order-3 flex w-full items-center gap-2 sm:order-none sm:w-auto sm:flex-1 lg:max-w-xs"
            onSubmit={(e) => {
              e.preventDefault();
              router.push(`/courses?q=${encodeURIComponent(q)}`);
            }}
          >
            <label htmlFor="global-search" className="sr-only">
              Search courses
            </label>
            <div className="relative w-full">
              <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input id="global-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search courses" className="field !min-h-10 !py-2 pl-10" />
            </div>
          </form>

          <div className="ml-auto flex items-center gap-2">
            <button type="button" onClick={toggleTheme} className="btn btn-ghost !min-h-10 !px-3" aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}>
              <Icon name={dark ? "sun" : "moon"} />
            </button>
            {user && (
              <div className="flex items-center gap-2">
                <span className="hidden text-right text-sm leading-tight md:block">
                  <strong className="block">{user.name}</strong>
                  <span className="text-muted capitalize">{user.role}</span>
                </span>
                <span aria-hidden className="grid h-10 w-10 place-items-center rounded-full border-2 border-ink bg-highlight font-display font-bold text-on-highlight">
                  {user.name.charAt(0).toUpperCase()}
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    await logout();
                    router.replace("/login");
                  }}
                  className="btn btn-ghost !min-h-10 !px-3"
                  aria-label="Log out"
                >
                  <Icon name="logout" />
                </button>
              </div>
            )}
          </div>
        </div>
        <nav aria-label="Main" className="mx-auto max-w-6xl overflow-x-auto px-2 sm:px-4">
          <ul className="flex min-w-max gap-1">
            {nav.map((n) => {
              const on = path === n.href || (n.href !== "/dashboard" && path.startsWith(n.href));
              return (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    aria-current={on ? "page" : undefined}
                    className={`flex items-center gap-2 border-b-[3px] px-3 py-2.5 text-sm transition-colors ${on ? "border-accent font-semibold text-ink" : "border-transparent text-muted hover:text-ink"}`}
                  >
                    <Icon name={n.icon} size={16} />
                    {n.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </header>

      {mode === "local" && (
        <div className="border-b-2 border-ink bg-highlight px-4 py-1.5 text-center text-xs font-medium text-on-highlight">
          Demo mode: data is saved in this browser only. Add Supabase keys to .env.local to go online.
        </div>
      )}

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {ready && user ? (
          <div className="rise">{children}</div>
        ) : (
          <div className="flex flex-col gap-6" aria-busy="true">
            <Skeleton className="h-12 w-2/3" />
            <Skeleton className="h-56 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        )}
      </main>
    </div>
  );
}
