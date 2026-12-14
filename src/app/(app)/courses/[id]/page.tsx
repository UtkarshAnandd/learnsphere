"use client";

import Link from "next/link";
import { Suspense, useMemo, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useApp } from "@/components/AppProvider";
import { EmptyState, Grade, Icon, LessonPlayer, ProgressBar, RatingPicker } from "@/components/ui";
import { courseStats } from "@/lib/stats";
import { formatDuration } from "@/lib/youtube";

export default function CoursePage() {
  return (
    <Suspense>
      <CourseView />
    </Suspense>
  );
}

function CourseView() {
  const { id } = useParams<{ id: string }>();
  const params = useSearchParams();
  const router = useRouter();
  const { courses, progress, setLessonProgress } = useApp();
  const course = courses.find((c) => c.id === id);
  const stat = useMemo(() => (course ? courseStats([course], progress)[0] : null), [course, progress]);
  const [error, setError] = useState<string | null>(null);
  const [interacted, setInteracted] = useState(false);
  // Pin the lesson we opened on, so rating it doesn't jump ahead to the next one.
  const [openedOn] = useState(() => (stat?.nextLesson ?? course?.lessons[0])?.id);

  if (!course || !stat) {
    return <EmptyState title="Course not found" action={<Link href="/courses" className="btn btn-primary">Back to courses</Link>} />;
  }
  if (!course.lessons.length) {
    return <EmptyState title="This course has no lessons yet" action={<Link href="/upload" className="btn btn-primary">Upload a video</Link>} />;
  }

  const lessonId = params.get("lesson");
  const lesson = course.lessons.find((l) => l.id === lessonId) ?? course.lessons.find((l) => l.id === openedOn) ?? course.lessons[0];
  const idx = course.lessons.indexOf(lesson);
  const next = course.lessons[idx + 1];
  const prev = course.lessons[idx - 1];
  const p = progress.find((x) => x.lessonId === lesson.id);

  const go = (lid: string) => {
    setInteracted(true);
    router.replace(`/courses/${course.id}?lesson=${lid}`, { scroll: false });
    if (window.innerWidth < 1024) window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const save = async (patch: { completed?: boolean; rating?: number }) => {
    setError(null);
    try {
      await setLessonProgress(course.id, lesson.id, patch);
    } catch (e) {
      setError(`Couldn't save: ${(e as Error).message}`);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <Link href="/courses" className="hover:underline">
          Courses
        </Link>{" "}
        / <span className="text-ink">{course.title}</span>
      </nav>

      <div className="grid gap-7 lg:grid-cols-[1fr_340px]">
        <div className="flex min-w-0 flex-col gap-5">
          <div className="sheet sheet-lift overflow-hidden">
            <LessonPlayer key={lesson.id} lesson={lesson} autoload={interacted} />
          </div>

          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="kicker">
                Lesson {idx + 1} of {course.lessons.length}
              </p>
              <h1 className="font-display text-2xl font-bold leading-snug sm:text-3xl">{lesson.title}</h1>
              <p className="text-muted">
                {course.title} · {course.instructor}
              </p>
            </div>
            <button
              type="button"
              onClick={() => save({ completed: !p?.completed })}
              aria-pressed={!!p?.completed}
              className={`btn ${p?.completed ? "border-2 border-good text-good" : "btn-primary"}`}
            >
              <Icon name="check" size={16} />
              {p?.completed ? "Completed" : "Mark complete"}
            </button>
          </div>

          <div className="sheet flex flex-col gap-4 p-5">
            <RatingPicker value={p?.rating ?? null} onChange={(rating) => save({ rating, completed: true })} />
            <p className="text-sm text-muted">Rating a lesson also marks it complete. Low ratings show up on your dashboard to revise.</p>
            {error && (
              <p role="alert" className="text-sm text-danger">
                {error}
              </p>
            )}
          </div>

          <div className="flex flex-wrap justify-between gap-3">
            {prev ? (
              <button type="button" className="btn btn-ghost" onClick={() => go(prev.id)}>
                ← Previous
              </button>
            ) : (
              <span />
            )}
            {next && (
              <button type="button" className="btn btn-marker" onClick={() => go(next.id)}>
                Next lesson <Icon name="arrow" size={16} />
              </button>
            )}
          </div>

          {course.description && (
            <section className="flex flex-col gap-2">
              <h2 className="font-display text-xl font-bold">About this course</h2>
              <p className="max-w-prose text-muted">{course.description}</p>
            </section>
          )}
        </div>

        <aside className="sheet h-fit overflow-hidden lg:sticky lg:top-36">
          <div className="flex flex-col gap-2 border-b-2 border-ink p-4">
            <div className="flex items-center justify-between gap-3">
              <strong className="font-display text-lg">Lessons</strong>
              <Grade avg={stat.avgRating} />
            </div>
            <ProgressBar pct={stat.pct} label="Course progress" />
            <span className="text-xs text-muted">
              {stat.done} of {stat.total} done · {stat.pct}%
            </span>
          </div>
          <ol className="max-h-[60vh] overflow-y-auto">
            {course.lessons.map((l, i) => {
              const lp = progress.find((x) => x.lessonId === l.id);
              const on = l.id === lesson.id;
              return (
                <li key={l.id}>
                  <button
                    type="button"
                    onClick={() => go(l.id)}
                    aria-current={on ? "true" : undefined}
                    className={`flex w-full items-start gap-3 border-b border-rule px-4 py-3 text-left transition-colors ${on ? "bg-highlight/40" : "hover:bg-paper"}`}
                  >
                    <span
                      className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 text-xs font-bold ${lp?.completed ? "border-good bg-good text-card" : "border-ink"}`}
                    >
                      {lp?.completed ? <Icon name="check" size={12} /> : i + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`block text-sm leading-snug ${on ? "font-semibold" : ""}`}>{l.title}</span>
                      <span className="text-xs text-muted">
                        {l.youtubeId ? "YouTube" : "Uploaded"}
                        {l.durationSec ? ` · ${formatDuration(l.durationSec)}` : ""}
                        {lp?.rating ? ` · rated ${lp.rating}/5` : ""}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </aside>
      </div>
    </div>
  );
}
