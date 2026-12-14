"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatDuration, thumbUrl } from "@/lib/youtube";
import type { Course, Lesson } from "@/lib/types";
import { RATING_LABELS } from "@/lib/types";
import { useApp } from "./AppProvider";

/* ---------- Icons (inline stroke SVG, no icon library = less JS) ---------- */
type IconName = "play" | "upload" | "search" | "check" | "book" | "chart" | "home" | "studio" | "moon" | "sun" | "logout" | "x" | "plus" | "arrow" | "film";
const PATHS: Record<IconName, string> = {
  play: "M8 5v14l11-7z",
  upload: "M12 16V4m0 0-5 5m5-5 5 5M4 20h16",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm9 2-4-4",
  check: "m5 12 5 5L20 7",
  book: "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5Zm0 14a2 2 0 0 1 2-2h13",
  chart: "M4 20V10m6 10V4m6 16v-7m5 7H3",
  home: "M3 11 12 4l9 7v9h-6v-6H9v6H3z",
  studio: "M4 6h16v10H4zM8 20h8M12 16v4",
  moon: "M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z",
  sun: "M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM12 1v2m0 18v2M4.2 4.2l1.4 1.4m12.8 12.8 1.4 1.4M1 12h2m18 0h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4",
  logout: "M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11",
  x: "M6 6l12 12M18 6 6 18",
  plus: "M12 5v14M5 12h14",
  arrow: "M5 12h14m-6-6 6 6-6 6",
  film: "M4 4h16v16H4zM8 4v16M16 4v16M4 9h4m8 0h4M4 15h4m8 0h4",
};
export function Icon({ name, size = 18, className = "" }: { name: IconName; size?: number; className?: string }) {
  const fill = name === "play";
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" className={className} fill={fill ? "currentColor" : "none"} stroke={fill ? "none" : "currentColor"} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d={PATHS[name]} />
    </svg>
  );
}

/* ---------- Progress ---------- */
export function ProgressBar({ pct, label }: { pct: number; label?: string }) {
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-track" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label ?? "Progress"}>
      <div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Report-card grade from an average 1–5 understanding rating */
export function gradeFor(avg: number | null) {
  if (avg == null) return null;
  if (avg >= 4.5) return "A";
  if (avg >= 4) return "A−";
  if (avg >= 3.5) return "B+";
  if (avg >= 3) return "B";
  if (avg >= 2.5) return "C+";
  if (avg >= 2) return "C";
  return "D";
}
export function Grade({ avg, className = "" }: { avg: number | null; className?: string }) {
  const g = gradeFor(avg);
  if (!g) return <span className={`text-sm text-muted ${className}`}>Not rated</span>;
  const low = (avg ?? 5) < 2.5;
  return (
    <span className={`font-display text-xl font-bold ${low ? "text-danger" : ""} ${className}`} title={`Average understanding ${avg!.toFixed(1)} / 5`}>
      {g}
    </span>
  );
}

/* ---------- Understanding rating ---------- */
export function RatingPicker({ value, onChange }: { value: number | null; onChange: (v: number) => void }) {
  return (
    <fieldset>
      <legend className="label">How well did you understand this lesson?</legend>
      <div className="flex flex-wrap gap-2">
        {[1, 2, 3, 4, 5].map((n) => {
          const on = value === n;
          return (
            <button
              key={n}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(n)}
              className={`btn min-w-[88px] flex-col !gap-0 border-2 border-ink px-3 py-1 text-sm ${on ? "bg-highlight text-on-highlight" : "bg-card hover:bg-paper"}`}
            >
              <span className="font-display text-lg leading-tight">{n}</span>
              <span className="text-xs font-medium">{RATING_LABELS[n]}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/* ---------- Covers & thumbnails ---------- */
const TINTS = ["#2747c9", "#1f7a4d", "#b4531c", "#7a3fb0", "#0f6e8c", "#9c2f5a"];
function tintFor(s: string) {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return TINTS[h % TINTS.length];
}

export function CourseCover({ course, className = "h-40" }: { course: Course; className?: string }) {
  const yt = course.lessons.find((l) => l.youtubeId)?.youtubeId;
  return (
    <div className={`relative overflow-hidden border-b-2 border-ink ${className}`} style={{ background: tintFor(course.subject) }}>
      {yt ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={thumbUrl(yt)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" onError={(e) => (e.currentTarget.style.visibility = "hidden")} />
      ) : (
        <div className="grid h-full place-items-center text-white/90">
          <Icon name="film" size={40} />
        </div>
      )}
      <span className="absolute left-3 top-3 rounded bg-card px-2 py-0.5 text-xs font-semibold text-ink">{course.subject}</span>
    </div>
  );
}

export function CourseCard({ course, pct, done }: { course: Course; pct?: number; done?: number }) {
  const total = course.lessons.length;
  const hours = course.lessons.reduce((a, l) => a + (l.durationSec ?? 0), 0);
  return (
    <Link href={`/courses/${course.id}`} className="sheet group flex flex-col overflow-hidden transition-[transform,box-shadow] duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[5px_5px_0_var(--shadow)]">
      <CourseCover course={course} />
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="font-display text-lg font-bold leading-snug">{course.title}</h3>
        <p className="text-sm text-muted">
          {course.instructor} · {total} {total === 1 ? "lesson" : "lessons"}
          {hours ? ` · ${formatDuration(hours)}` : ""}
        </p>
        {pct !== undefined && (
          <div className="mt-auto flex flex-col gap-1.5 pt-2">
            <ProgressBar pct={pct} label={`${course.title} progress`} />
            <span className="text-xs text-muted">{pct === 100 ? "Completed" : `${done} of ${total} done`}</span>
          </div>
        )}
      </div>
    </Link>
  );
}

/* ---------- Video players ---------- */

/**
 * Lite YouTube embed: shows only the thumbnail until clicked, so a page full of
 * videos loads instantly. The heavy YouTube iframe loads on demand.
 */
export function LiteYouTube({ id, start, title, autoload = false }: { id: string; start?: number | null; title: string; autoload?: boolean }) {
  // Parent remounts this per lesson (key), so initial state is enough.
  const [on, setOn] = useState(autoload);
  const params = new URLSearchParams({ autoplay: "1", rel: "0", modestbranding: "1", playsinline: "1" });
  if (start) params.set("start", String(start));
  return (
    <div className="relative aspect-video w-full overflow-hidden bg-black">
      {on ? (
        <iframe
          className="absolute inset-0 h-full w-full"
          src={`https://www.youtube-nocookie.com/embed/${id}?${params}`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      ) : (
        <button type="button" onClick={() => setOn(true)} className="group absolute inset-0 h-full w-full" aria-label={`Play ${title}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={thumbUrl(id, "hq")} alt="" className="h-full w-full object-cover opacity-90 transition group-hover:opacity-100" />
          <span className="absolute left-1/2 top-1/2 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-ink bg-highlight text-ink shadow-[3px_3px_0_#1f1d1a] transition group-hover:scale-105">
            <Icon name="play" size={26} />
          </span>
        </button>
      )}
    </div>
  );
}

export function UploadedVideo({ url, title }: { url: string; title: string }) {
  const { resolveVideoUrl } = useApp();
  const [state, setState] = useState<{ url: string; src?: string; err?: string } | null>(null);
  useEffect(() => {
    let live = true;
    resolveVideoUrl(url)
      .then((s) => live && setState({ url, src: s }))
      .catch((e) => live && setState({ url, err: (e as Error).message }));
    return () => {
      live = false;
    };
  }, [url, resolveVideoUrl]);
  const current = state?.url === url ? state : null;
  const src = current?.src ?? null;
  const err = current?.err ?? null;
  return (
    <div className="relative aspect-video w-full overflow-hidden bg-black">
      {err ? (
        <p className="grid h-full place-items-center p-6 text-center text-sm text-white">{err}</p>
      ) : src ? (
        <video src={src} controls playsInline preload="metadata" className="h-full w-full" aria-label={title} />
      ) : (
        <div className="h-full w-full animate-pulse bg-neutral-800" />
      )}
    </div>
  );
}

export function LessonPlayer({ lesson, autoload }: { lesson: Lesson; autoload?: boolean }) {
  if (lesson.youtubeId) return <LiteYouTube id={lesson.youtubeId} start={lesson.startSec} title={lesson.title} autoload={autoload} />;
  if (lesson.videoUrl) return <UploadedVideo url={lesson.videoUrl} title={lesson.title} />;
  return <div className="aspect-video w-full bg-black" />;
}

/* ---------- Misc ---------- */
export function PageTitle({ kicker, title, children }: { kicker?: string; title: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="flex flex-col gap-2">
      {kicker && <span className="kicker">{kicker}</span>}
      <h1 className="font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">{title}</h1>
      {children && <p className="max-w-2xl text-muted">{children}</p>}
    </header>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="sheet flex flex-col items-start gap-3 border-dashed p-6">
      <strong className="font-display text-lg">{title}</strong>
      {children && <p className="text-muted">{children}</p>}
      {action}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-track ${className}`} />;
}

export function formatBytes(n: number) {
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
