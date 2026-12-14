"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useApp } from "@/components/AppProvider";
import { CourseCard, CourseCover, EmptyState, Grade, Icon, ProgressBar } from "@/components/ui";
import { averageRating, courseStats, needsRevision, overall, subjectStats } from "@/lib/stats";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export default function Dashboard() {
  const { user, courses, progress, uploads } = useApp();
  const stats = useMemo(() => courseStats(courses, progress), [courses, progress]);
  const subjects = useMemo(() => subjectStats(stats, progress), [stats, progress]);
  const revise = useMemo(() => needsRevision(courses, progress), [courses, progress]);
  const started = stats.filter((s) => s.started && s.pct < 100).sort((a, b) => (b.lastActivity ?? "").localeCompare(a.lastActivity ?? ""));
  const current = started[0];
  const notStarted = stats.filter((s) => !s.started).slice(0, 3);
  const avg = averageRating(progress);
  const completedLessons = progress.filter((p) => p.completed).length;
  const firstName = user!.name.split(" ")[0];

  return (
    <div className="flex flex-col gap-10">
      <h1 className="font-display text-3xl font-bold leading-tight tracking-tight sm:text-[44px]">
        {greeting()}, {firstName}.
        <br />
        {current ? (
          <>
            You&apos;re <span className="mark">{current.pct}% through</span> {current.course.title}.
          </>
        ) : (
          <>
            Pick a course and <span className="mark">start today.</span>
          </>
        )}
      </h1>

      <section className="grid gap-7 lg:grid-cols-[1.15fr_1fr]">
        {current ? (
          <div className="sheet sheet-lift overflow-hidden">
            <CourseCover course={current.course} className="h-48 sm:h-56" />
            <div className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="min-w-0">
                <p className="kicker">Up next</p>
                <strong className="block font-display text-lg">{current.nextLesson?.title}</strong>
                <p className="text-sm text-muted">
                  {current.course.title} · {current.done} of {current.total} lessons done
                </p>
              </div>
              <Link href={`/courses/${current.course.id}?lesson=${current.nextLesson?.id ?? ""}`} className="btn btn-primary">
                <Icon name="play" size={16} /> Resume
              </Link>
            </div>
          </div>
        ) : (
          <EmptyState title="Nothing in progress yet" action={<Link href="/courses" className="btn btn-primary">Browse courses</Link>}>
            Open any course and mark your first lesson complete. Your progress and report card fill in here.
          </EmptyState>
        )}

        <div className="sheet flex flex-col gap-4 p-5 sm:p-6">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-display text-2xl font-bold">Report card</h2>
            <Link href="/progress" className="text-sm font-semibold text-accent-ink hover:underline">
              Details
            </Link>
          </div>
          {subjects.length ? (
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="text-xs text-muted">
                  <th className="py-1.5 font-semibold">Subject</th>
                  <th className="py-1.5 font-semibold">Done</th>
                  <th className="py-1.5 font-semibold">Understood</th>
                </tr>
              </thead>
              <tbody>
                {subjects.map((s) => (
                  <tr key={s.subject} className="border-t border-rule">
                    <td className="py-2.5 pr-3">{s.subject}</td>
                    <td className="w-[38%] py-2.5 pr-3">
                      <div className="flex items-center gap-2">
                        <ProgressBar pct={s.pct} label={`${s.subject} progress`} />
                        <span className="w-10 shrink-0 text-right text-sm tabular-nums">{s.pct}%</span>
                      </div>
                    </td>
                    <td className="py-2.5">
                      <Grade avg={s.avgRating} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-muted">Your subjects appear here once you start a course.</p>
          )}
          <p className="text-sm text-muted">Grade comes from your own 1–5 rating after each lesson.</p>
          {revise.length > 0 && (
            <div className="rounded-md border-2 border-dashed border-danger p-3 text-sm">
              <strong className="text-danger">Revise these:</strong>{" "}
              {revise.slice(0, 3).map((r, i) => (
                <span key={r.lesson.id}>
                  {i > 0 && ", "}
                  <Link className="underline" href={`/courses/${r.course.id}?lesson=${r.lesson.id}`}>
                    {r.lesson.title}
                  </Link>
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      <section aria-label="Summary" className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {[
          { label: "Overall progress", value: `${overall(stats)}%` },
          { label: "Lessons completed", value: completedLessons },
          { label: "Avg understanding", value: avg ? `${avg.toFixed(1)} / 5` : "–" },
          { label: "Videos uploaded", value: uploads.length },
        ].map((s) => (
          <div key={s.label} className="sheet p-4">
            <p className="text-sm text-muted">{s.label}</p>
            <p className="font-display text-3xl font-bold tabular-nums">{s.value}</p>
          </div>
        ))}
      </section>

      {started.length > 1 && (
        <section className="flex flex-col gap-4">
          <h2 className="font-display text-2xl font-bold">Continue learning</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {started.slice(1, 4).map((s) => (
              <CourseCard key={s.course.id} course={s.course} pct={s.pct} done={s.done} />
            ))}
          </div>
        </section>
      )}

      {notStarted.length > 0 && (
        <section className="flex flex-col gap-4">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-2xl font-bold">On the shelf</h2>
            <Link href="/courses" className="text-sm font-semibold text-accent-ink hover:underline">
              All courses
            </Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {notStarted.map((s) => (
              <CourseCard key={s.course.id} course={s.course} />
            ))}
          </div>
        </section>
      )}

      <section className="sheet flex flex-wrap items-center justify-between gap-4 border-dashed p-5">
        <div>
          <strong className="font-display text-lg">Have a recorded class?</strong>
          <p className="text-muted">Upload it from your gallery and watch it here, with progress tracking.</p>
        </div>
        <Link href="/upload" className="btn btn-marker">
          <Icon name="upload" size={16} /> Upload video
        </Link>
      </section>
    </div>
  );
}
