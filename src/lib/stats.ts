import type { Course, Lesson, Progress } from "./types";

export interface CourseStat {
  course: Course;
  done: number;
  total: number;
  pct: number;
  avgRating: number | null;
  started: boolean;
  nextLesson: Lesson | null;
  lastActivity: string | null;
}

export interface SubjectStat {
  subject: string;
  done: number;
  total: number;
  pct: number;
  avgRating: number | null;
  ratedCount: number;
}

export function courseStats(courses: Course[], progress: Progress[]): CourseStat[] {
  const byLesson = new Map(progress.map((p) => [p.lessonId, p]));
  return courses.map((course) => {
    const ps = course.lessons.map((l) => byLesson.get(l.id)).filter(Boolean) as Progress[];
    const done = ps.filter((p) => p.completed).length;
    const ratings = ps.map((p) => p.rating).filter((r): r is number => r != null);
    const total = course.lessons.length;
    const nextLesson = course.lessons.find((l) => !byLesson.get(l.id)?.completed) ?? null;
    const lastActivity = ps.reduce<string | null>((a, p) => (!a || p.updatedAt > a ? p.updatedAt : a), null);
    return {
      course,
      done,
      total,
      pct: total ? Math.round((done / total) * 100) : 0,
      avgRating: ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null,
      started: ps.length > 0,
      nextLesson,
      lastActivity,
    };
  });
}

/** Per-subject progress counts only courses the learner has started, so untouched catalogue courses don't drag it down. */
export function subjectStats(stats: CourseStat[], progress: Progress[]): SubjectStat[] {
  const map = new Map<string, SubjectStat & { ratingSum: number }>();
  const byLesson = new Map(progress.map((p) => [p.lessonId, p]));
  for (const s of stats.filter((x) => x.started)) {
    const key = s.course.subject;
    const cur = map.get(key) ?? { subject: key, done: 0, total: 0, pct: 0, avgRating: null, ratedCount: 0, ratingSum: 0 };
    cur.done += s.done;
    cur.total += s.total;
    for (const l of s.course.lessons) {
      const r = byLesson.get(l.id)?.rating;
      if (r != null) {
        cur.ratingSum += r;
        cur.ratedCount += 1;
      }
    }
    map.set(key, cur);
  }
  return [...map.values()]
    .map(({ ratingSum, ...s }) => ({
      ...s,
      pct: s.total ? Math.round((s.done / s.total) * 100) : 0,
      avgRating: s.ratedCount ? ratingSum / s.ratedCount : null,
    }))
    .sort((a, b) => b.pct - a.pct);
}

export function needsRevision(courses: Course[], progress: Progress[]) {
  const lessons = new Map(courses.flatMap((c) => c.lessons.map((l) => [l.id, { lesson: l, course: c }] as const)));
  return progress
    .filter((p) => p.rating != null && p.rating <= 2 && lessons.has(p.lessonId))
    .map((p) => ({ ...lessons.get(p.lessonId)!, rating: p.rating! }));
}

export function overall(stats: CourseStat[]) {
  const started = stats.filter((s) => s.started);
  const done = started.reduce((a, s) => a + s.done, 0);
  const total = started.reduce((a, s) => a + s.total, 0);
  return total ? Math.round((done / total) * 100) : 0;
}

export function averageRating(progress: Progress[]) {
  const r = progress.map((p) => p.rating).filter((x): x is number => x != null);
  return r.length ? r.reduce((a, b) => a + b, 0) / r.length : null;
}
