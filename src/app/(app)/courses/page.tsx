"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useApp } from "@/components/AppProvider";
import { CourseCard, EmptyState, Icon, PageTitle } from "@/components/ui";
import { courseStats } from "@/lib/stats";

export default function CoursesPage() {
  return (
    <Suspense>
      <Courses />
    </Suspense>
  );
}

function Courses() {
  const { courses, progress } = useApp();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [subject, setSubject] = useState("All");
  const stats = useMemo(() => courseStats(courses, progress), [courses, progress]);
  const subjects = useMemo(() => ["All", ...Array.from(new Set(courses.map((c) => c.subject)))], [courses]);

  const filtered = stats.filter((s) => {
    const t = q.trim().toLowerCase();
    const matchQ = !t || [s.course.title, s.course.subject, s.course.instructor, ...s.course.lessons.map((l) => l.title)].some((x) => x.toLowerCase().includes(t));
    return matchQ && (subject === "All" || s.course.subject === subject);
  });

  return (
    <div className="flex flex-col gap-8">
      <PageTitle kicker="Library" title="Courses">
        Every course is split into lessons. Open one to start; your progress saves as you go.
      </PageTitle>

      <div className="flex flex-col gap-3">
        <div className="relative">
          <label htmlFor="course-search" className="sr-only">
            Search courses
          </label>
          <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input id="course-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by title, subject, tutor or lesson" className="field pl-10" />
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by subject">
          {subjects.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={subject === s}
              onClick={() => setSubject(s)}
              className={`rounded-full border-2 border-ink px-4 py-1.5 text-sm font-medium ${subject === s ? "bg-ink text-paper" : "bg-card hover:bg-paper"}`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {filtered.length ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((s) => (
            <CourseCard key={s.course.id} course={s.course} pct={s.started ? s.pct : undefined} done={s.done} />
          ))}
        </div>
      ) : (
        <EmptyState title="No courses match">Try a different word, or clear the subject filter.</EmptyState>
      )}
    </div>
  );
}
