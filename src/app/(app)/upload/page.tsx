"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { EmptyState, formatBytes, Icon, PageTitle, ProgressBar, UploadedVideo } from "@/components/ui";
import { MAX_UPLOAD_MB } from "@/lib/store";
import { SUBJECTS } from "@/lib/types";

type Dest = "library" | "existing" | "new";

export default function UploadPage() {
  const { user, courses, uploads, uploadVideo } = useApp();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState<string>(SUBJECTS[0]);
  const myCourses = useMemo(() => courses.filter((c) => c.createdBy === user?.id), [courses, user]);
  const [dest, setDest] = useState<Dest>("library");
  const [courseId, setCourseId] = useState("");
  const [newCourse, setNewCourse] = useState("");
  const [pct, setPct] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ courseId: string | null } | null>(null);
  const [drag, setDrag] = useState(false);
  const [playing, setPlaying] = useState<string | null>(null);

  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  function pick(f: File | undefined) {
    setError(null);
    setDone(null);
    if (!f) return;
    if (!f.type.startsWith("video/")) return setError("That isn't a video file. Pick an MP4, MOV or WebM.");
    if (f.size > MAX_UPLOAD_MB * 1024 * 1024) return setError(`This video is ${formatBytes(f.size)}. The limit is ${MAX_UPLOAD_MB} MB; trim or compress it first.`);
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setTitle(f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    if (dest === "existing" && !courseId) return setError("Choose which course to add it to.");
    if (dest === "new" && !newCourse.trim()) return setError("Give the new course a name.");
    setError(null);
    setPct(0);
    try {
      const up = await uploadVideo(
        {
          file,
          title: title.trim() || file.name,
          subject,
          courseId: dest === "existing" ? courseId : null,
          newCourseTitle: dest === "new" ? newCourse.trim() : null,
        },
        setPct,
      );
      setDone({ courseId: up.courseId ?? null });
      setFile(null);
      setPreview(null);
      setTitle("");
      setNewCourse("");
      if (inputRef.current) inputRef.current.value = "";
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setPct(null);
    }
  }

  const uploading = pct !== null;

  return (
    <div className="flex flex-col gap-10">
      <PageTitle kicker="Upload" title="Upload a recorded video">
        Pick a video from your phone gallery or computer. Up to {MAX_UPLOAD_MB} MB per video.
      </PageTitle>

      <form onSubmit={submit} className="grid gap-7 lg:grid-cols-[1.1fr_1fr]">
        <div className="flex flex-col gap-4">
          <label
            htmlFor="video-file"
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              pick(e.dataTransfer.files?.[0]);
            }}
            className={`sheet flex min-h-64 cursor-pointer flex-col items-center justify-center gap-3 overflow-hidden border-dashed p-6 text-center transition-colors ${drag ? "bg-highlight/40" : "hover:bg-paper"}`}
          >
            {preview ? (
              <video src={preview} controls playsInline className="max-h-72 w-full rounded bg-black" />
            ) : (
              <>
                <span className="grid h-14 w-14 place-items-center rounded-full border-2 border-ink bg-highlight text-on-highlight">
                  <Icon name="upload" size={24} />
                </span>
                <strong className="font-display text-lg">Choose a video</strong>
                <span className="text-sm text-muted">Tap to open your gallery, or drag a file here</span>
              </>
            )}
            <input ref={inputRef} id="video-file" type="file" accept="video/*" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} disabled={uploading} />
          </label>
          {file && (
            <p className="text-sm text-muted">
              {file.name} · {formatBytes(file.size)}{" "}
              <button type="button" className="font-semibold text-accent-ink underline" onClick={() => inputRef.current?.click()}>
                Change
              </button>
            </p>
          )}
        </div>

        <div className="sheet flex flex-col gap-4 p-5 sm:p-6">
          <div>
            <label htmlFor="title" className="label">
              Video title
            </label>
            <input id="title" className="field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Normalisation in DBMS" required disabled={!file || uploading} />
          </div>
          <div>
            <label htmlFor="subject" className="label">
              Subject
            </label>
            <select id="subject" className="field" value={subject} onChange={(e) => setSubject(e.target.value)} disabled={uploading}>
              {SUBJECTS.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <fieldset className="flex flex-col gap-2">
            <legend className="label">Where should it go?</legend>
            {(
              [
                ["library", "Just my uploads"],
                ["new", "Start a new course with it"],
                ["existing", "Add to one of my courses"],
              ] as const
            ).map(([v, label]) =>
              v === "existing" && !myCourses.length ? null : (
                <label key={v} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md border-2 border-ink px-3">
                  <input type="radio" name="dest" value={v} checked={dest === v} onChange={() => setDest(v)} className="h-4 w-4 accent-[var(--accent)]" />
                  {label}
                </label>
              ),
            )}
          </fieldset>
          {dest === "new" && (
            <div>
              <label htmlFor="new-course" className="label">
                New course name
              </label>
              <input id="new-course" className="field" value={newCourse} onChange={(e) => setNewCourse(e.target.value)} placeholder="e.g. DBMS class recordings" />
            </div>
          )}
          {dest === "existing" && (
            <div>
              <label htmlFor="course" className="label">
                Course
              </label>
              <select id="course" className="field" value={courseId} onChange={(e) => setCourseId(e.target.value)}>
                <option value="">Choose a course</option>
                {myCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          {uploading && (
            <div className="flex flex-col gap-1.5" aria-live="polite">
              <ProgressBar pct={pct} label="Upload progress" />
              <span className="text-sm text-muted">Uploading… {pct}%</span>
            </div>
          )}
          {error && (
            <p role="alert" className="rounded-md border-2 border-danger px-3 py-2 text-sm text-danger">
              {error}
            </p>
          )}
          {done && (
            <p role="status" className="rounded-md border-2 border-good px-3 py-2 text-sm">
              Uploaded.{" "}
              {done.courseId ? (
                <Link className="font-semibold underline" href={`/courses/${done.courseId}`}>
                  Open the course
                </Link>
              ) : (
                "It's in your uploads below."
              )}
            </p>
          )}

          <button type="submit" className="btn btn-primary mt-auto" disabled={!file || uploading}>
            <Icon name="upload" size={16} /> {uploading ? "Uploading…" : "Upload video"}
          </button>
        </div>
      </form>

      <section className="flex flex-col gap-4">
        <h2 className="font-display text-2xl font-bold">My uploads</h2>
        {uploads.length ? (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {uploads.map((u) => (
              <li key={u.id} className="sheet overflow-hidden">
                {playing === u.id ? (
                  <UploadedVideo url={u.videoUrl} title={u.title} />
                ) : (
                  <button type="button" onClick={() => setPlaying(u.id)} className="grid aspect-video w-full place-items-center border-b-2 border-ink bg-ink text-paper" aria-label={`Play ${u.title}`}>
                    <span className="grid h-12 w-12 place-items-center rounded-full border-2 border-paper bg-highlight text-on-highlight">
                      <Icon name="play" size={20} />
                    </span>
                  </button>
                )}
                <div className="flex flex-col gap-1 p-4">
                  <strong className="leading-snug">{u.title}</strong>
                  <span className="text-sm text-muted">
                    {u.subject} · {formatBytes(u.size)} · {new Date(u.createdAt).toLocaleDateString()}
                  </span>
                  {u.courseId && (
                    <Link href={`/courses/${u.courseId}`} className="text-sm font-semibold text-accent-ink hover:underline">
                      In a course →
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="No uploads yet">Videos you upload appear here, ready to play.</EmptyState>
        )}
      </section>
    </div>
  );
}
