"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useApp } from "@/components/AppProvider";
import type { Role } from "@/lib/types";

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const { login, signup, user, ready, mode } = useApp();
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/dashboard";
  const [tab, setTab] = useState<"login" | "signup">("login");
  const [role, setRole] = useState<Role>("student");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (ready && user) router.replace(next.startsWith("/") ? next : "/dashboard");
  }, [ready, user, router, next]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email")).trim();
    const password = String(f.get("password"));
    setBusy(true);
    setError(null);
    try {
      if (tab === "login") await login(email, password);
      else {
        const name = String(f.get("name")).trim();
        if (password.length < 6) throw new Error("Use at least 6 characters for the password.");
        await signup(name, email, password, role);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="grid w-full max-w-5xl items-center gap-10 md:grid-cols-[1.1fr_1fr]">
        <section className="flex flex-col gap-5">
          <span className="font-display text-2xl font-bold">
            Learn<span className="mark">Sphere</span>
          </span>
          <h1 className="font-display text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl">
            Learn something new <span className="mark">every day.</span>
          </h1>
          <ul className="flex flex-col gap-2 text-muted">
            <li>Watch full courses, split into short lessons.</li>
            <li>Upload your own recorded classes from your phone or laptop.</li>
            <li>Rate how well you understood each lesson and see your report card.</li>
          </ul>
        </section>

        <section className="sheet sheet-lift p-6 sm:p-8">
          <div role="tablist" aria-label="Account" className="mb-6 grid grid-cols-2 border-2 border-ink">
            {(["login", "signup"] as const).map((t) => (
              <button
                key={t}
                role="tab"
                type="button"
                aria-selected={tab === t}
                onClick={() => {
                  setTab(t);
                  setError(null);
                }}
                className={`min-h-11 text-sm font-semibold ${tab === t ? "bg-ink text-paper" : "bg-card text-ink"}`}
              >
                {t === "login" ? "Log in" : "Create account"}
              </button>
            ))}
          </div>

          <form onSubmit={onSubmit} className="flex flex-col gap-4">
            {tab === "signup" && (
              <>
                <div>
                  <label htmlFor="name" className="label">
                    Your name
                  </label>
                  <input id="name" name="name" required autoComplete="name" className="field" placeholder="Riya Sharma" />
                </div>
                <fieldset>
                  <legend className="label">I am a</legend>
                  <div className="grid grid-cols-2 gap-2">
                    {(["student", "tutor"] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        aria-pressed={role === r}
                        onClick={() => setRole(r)}
                        className={`btn border-2 border-ink capitalize ${role === r ? "bg-highlight text-on-highlight" : "bg-card"}`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                  <p className="mt-1.5 text-xs text-muted">Tutors can also add YouTube courses in Tutor Studio.</p>
                </fieldset>
              </>
            )}
            <div>
              <label htmlFor="email" className="label">
                Email
              </label>
              <input id="email" name="email" type="email" required autoComplete="email" className="field" placeholder="you@college.edu" />
            </div>
            <div>
              <label htmlFor="password" className="label">
                Password
              </label>
              <input id="password" name="password" type="password" required autoComplete={tab === "login" ? "current-password" : "new-password"} className="field" />
            </div>

            {error && (
              <p role="alert" className="rounded-md border-2 border-danger px-3 py-2 text-sm text-danger">
                {error}
              </p>
            )}

            <button type="submit" disabled={busy} className="btn btn-primary mt-2 w-full">
              {busy ? "Please wait…" : tab === "login" ? "Log in" : "Create account"}
            </button>
            {mode === "local" && <p className="text-center text-xs text-muted">Demo mode: accounts are stored in this browser only.</p>}
          </form>
        </section>
      </div>
    </main>
  );
}
