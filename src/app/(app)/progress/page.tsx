"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useApp } from "@/components/AppProvider";
import { EmptyState, Grade, PageTitle, ProgressBar } from "@/components/ui";
import { averageRating, courseStats, needsRevision, overall, subjectStats } from "@/lib/stats";
import { RATING_LABELS } from "@/lib/types";

export default function ProgressPage() {
  const { courses, progress } = useApp();
  const stats = useMemo(() => courseStats(courses, progress), [courses, progress]);
  const subjects = useMemo(() => subjectStats(stats, progress), [stats, progress]);
  const revise = useMemo(() => needsRevision(courses, progress), [courses, progress]);
  const started = stats.filter((s) => s.started);
  const pct = overall(stats);
  const avg = averageRating(progress);

  // Rating distribution, 1–5
  const dist = [1, 2, 3, 4, 5].map((n) => progress.filter((p) => p.rating === n).length);
  const maxDist = Math.max(1, ...dist);

  if (!started.length) {
    return (
      <div className="flex flex-col gap-8">
        <PageTitle kicker="Progress" title="Your report card" />
        <EmptyState title="No progress yet" action={<Link href="/courses" className="btn btn-primary">Start a course</Link>}>
          Finish and rate your first lesson, and this page shows how far you are in each subject and how well you understood it.
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-10">
      <PageTitle kicker="Progress" title="Your report card">
        Progress is how much you&apos;ve finished. Understanding is your own 1–5 rating after each lesson.
      </PageTitle>

      <section className="grid gap-6 md:grid-cols-[auto_1fr]">
        <div className="sheet sheet-lift flex items-center gap-6 p-6">
          <div
            className="relative grid h-32 w-32 shrink-0 place-items-center rounded-full"
            style={{ background: `conic-gradient(var(--accent) ${pct}%, var(--track) ${pct}%)` }}
            role="img"
            aria-label={`Overall progress ${pct}%`}
          >
            <div className="absolute inset-3 rounded-full bg-card" />
            <span className="relative font-display text-3xl font-bold">{pct}%</span>
          </div>
          <div>
            <p className="text-sm text-muted">Average understanding</p>
            <p className="font-display text-3xl font-bold">{avg ? `${avg.toFixed(1)} / 5` : "–"}</p>
            <Grade avg={avg} />
          </div>
        </div>

        <div className="sheet flex flex-col gap-3 p-6">
          <h2 className="font-display text-xl font-bold">How you rated your lessons</h2>
          <div className="flex h-36 items-end gap-3" role="img" aria-label={`Ratings: ${dist.map((d, i) => `${RATING_LABELS[i + 1]} ${d}`).join(", ")}`}>
            {dist.map((d, i) => (
              <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <span className="text-xs tabular-nums text-muted">{d}</span>
                <div className={`w-full rounded-t ${d ? "border-2 border-ink" : ""} ${i < 2 ? "bg-danger/70" : "bg-accent"}`} style={{ height: `${(d / maxDist) * 100}%`, minHeight: d ? 6 : 0 }} />
                <span className="text-xs">{RATING_LABELS[i + 1]}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="font-display text-2xl font-bold">By subject</h2>
        <div className="sheet overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-left">
            <thead>
              <tr className="border-b-2 border-ink text-sm">
                <th className="p-4 font-semibold">Subject</th>
                <th className="p-4 font-semibold">Progress</th>
                <th className="p-4 font-semibold">Lessons</th>
                <th className="p-4 font-semibold">Understood</th>
              </tr>
            </thead>
            <tbody>
              {subjects.map((s) => (
                <tr key={s.subject} className="border-b border-rule last:border-0">
                  <td className="p-4 font-medium">{s.subject}</td>
                  <td className="w-1/3 p-4">
                    <div className="flex items-center gap-3">
                      <ProgressBar pct={s.pct} label={`${s.subject} progress`} />
                      <span className="w-10 text-right text-sm tabular-nums">{s.pct}%</span>
                    </div>
                  </td>
                  <td className="p-4 text-sm tabular-nums text-muted">
                    {s.done} / {s.total}
                  </td>
                  <td className="p-4">
                    <Grade avg={s.avgRating} />
                    {s.avgRating != null && <span className="ml-2 text-sm text-muted">{s.avgRating.toFixed(1)}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {revise.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="font-display text-2xl font-bold">
            <span className="mark">Revise these</span>
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {revise.map((r) => (
              <li key={r.lesson.id}>
                <Link href={`/courses/${r.course.id}?lesson=${r.lesson.id}`} className="sheet flex items-center justify-between gap-3 p-4 hover:bg-paper">
                  <span>
                    <strong className="block">{r.lesson.title}</strong>
                    <span className="text-sm text-muted">{r.course.title}</span>
                  </span>
                  <span className="text-sm font-semibold text-danger">{RATING_LABELS[r.rating]}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-4">
        <h2 className="font-display text-2xl font-bold">By course</h2>
        <div className="flex flex-col gap-3">
          {started.map((s) => (
            <Link key={s.course.id} href={`/courses/${s.course.id}`} className="sheet flex flex-col gap-2 p-4 hover:bg-paper">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <strong className="font-display text-lg">{s.course.title}</strong>
                <span className="text-sm text-muted">
                  {s.done} / {s.total} lessons · {s.pct}%
                </span>
              </div>
              <ProgressBar pct={s.pct} label={`${s.course.title} progress`} />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
