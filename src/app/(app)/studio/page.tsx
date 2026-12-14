"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { EmptyState, Icon, PageTitle } from "@/components/ui";
import { SUBJECTS } from "@/lib/types";
import { formatDuration, thumbUrl, type YouTubeImport, type YouTubeVideo } from "@/lib/youtube";

type Row = YouTubeVideo & { key: string; startSec?: number | null };

export default function StudioPage() {
  const { user, courses, createCourse } = useApp();
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState<string>(SUBJECTS[0]);
  const [description, setDescription] = useState("");
  const [links, setLinks] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [fetching, setFetching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState<string[]>([]);
  const mine = useMemo(() => courses.filter((c) => c.createdBy === user?.id), [courses, user]);

  if (user?.role !== "tutor") {
    return (
      <EmptyState title="Tutor Studio is for tutors" action={<Link href="/upload" className="btn btn-primary">Upload a video instead</Link>}>
        Tutors can turn a YouTube playlist into a course here. Sign up with the tutor role to use it.
      </EmptyState>
    );
  }

  async function fetchVideos() {
    const lines = links.split(/\s+/).map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return setError("Paste at least one YouTube playlist or video link.");
    setFetching(true);
    setError(null);
    setNotes([]);
    const found: Row[] = [];
    const problems: string[] = [];
    // Fetch all links in parallel; one bad link doesn't block the rest.
    const results = await Promise.allSettled(
      lines.map(async (url) => {
        const res = await fetch(`/api/youtube?url=${encodeURIComponent(url)}`);
        const json = await res.json();
        if (!res.ok) throw new Error(`${url}: ${json.error}`);
        return json as YouTubeImport & { startSec?: number };
      }),
    );
    for (const r of results) {
      if (r.status === "rejected") problems.push((r.reason as Error).message);
      else {
        if (!title && r.value.kind === "playlist") setTitle(r.value.title);
        for (const v of r.value.videos) found.push({ ...v, key: `${v.youtubeId}-${found.length}`, startSec: r.value.startSec ?? null });
      }
    }
    setRows((prev) => [...prev, ...found]);
    setNotes(problems);
    setLinks(problems.length ? lines.filter((l) => problems.some((p) => p.startsWith(l))).join("\n") : "");
    setFetching(false);
  }

  function move(i: number, d: -1 | 1) {
    setRows((r) => {
      const n = [...r];
      const j = i + d;
      if (j < 0 || j >= n.length) return r;
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return setError("Give the course a title.");
    if (!rows.length) return setError("Add at least one video first.");
    setSaving(true);
    setError(null);
    try {
      const c = await createCourse({
        title: title.trim(),
        subject,
        description: description.trim(),
        lessons: rows.map((r) => ({ title: r.title, youtubeId: r.youtubeId, durationSec: r.durationSec, startSec: r.startSec ?? null })),
      });
      router.push(`/courses/${c.id}`);
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-10">
      <PageTitle kicker="Tutor Studio" title="Turn YouTube videos into a course">
        Paste a playlist link to import every video at once, or paste single video links, one per line. Students see each video as a lesson.
      </PageTitle>

      <form onSubmit={save} className="grid gap-7 lg:grid-cols-[1fr_1.1fr]">
        <div className="sheet flex flex-col gap-4 p-5 sm:p-6">
          <div>
            <label htmlFor="links" className="label">
              YouTube links
            </label>
            <textarea
              id="links"
              rows={4}
              className="field font-mono text-sm"
              value={links}
              onChange={(e) => setLinks(e.target.value)}
              placeholder={"https://www.youtube.com/playlist?list=…\nhttps://youtu.be/…"}
            />
          </div>
          <button type="button" onClick={fetchVideos} disabled={fetching} className="btn btn-marker">
            <Icon name="plus" size={16} /> {fetching ? "Fetching videos…" : "Fetch videos"}
          </button>
          {notes.length > 0 && (
            <ul role="alert" className="flex flex-col gap-1 rounded-md border-2 border-danger px-3 py-2 text-sm text-danger">
              {notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          )}
          <hr className="border-rule" />
          <div>
            <label htmlFor="ctitle" className="label">
              Course title
            </label>
            <input id="ctitle" className="field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Operating Systems, Unit 1" />
          </div>
          <div>
            <label htmlFor="csubject" className="label">
              Subject
            </label>
            <select id="csubject" className="field" value={subject} onChange={(e) => setSubject(e.target.value)}>
              {SUBJECTS.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="cdesc" className="label">
              Description
            </label>
            <textarea id="cdesc" rows={3} className="field" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What will students learn?" />
          </div>
          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
          <button type="submit" disabled={saving || !rows.length} className="btn btn-primary">
            {saving ? "Publishing…" : `Publish course${rows.length ? ` (${rows.length} lessons)` : ""}`}
          </button>
        </div>

        <div className="flex flex-col gap-3">
          <h2 className="font-display text-xl font-bold">Lessons {rows.length > 0 && <span className="text-muted">({rows.length})</span>}</h2>
          {rows.length ? (
            <ol className="sheet divide-y divide-rule overflow-hidden">
              {rows.map((r, i) => (
                <li key={r.key} className="flex items-center gap-3 p-3">
                  <span className="w-6 shrink-0 text-center text-sm text-muted">{i + 1}</span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={thumbUrl(r.youtubeId)} alt="" loading="lazy" className="aspect-video w-28 shrink-0 rounded border-2 border-ink object-cover" />
                  <div className="min-w-0 flex-1">
                    <label className="sr-only" htmlFor={`t-${r.key}`}>
                      Lesson {i + 1} title
                    </label>
                    <input
                      id={`t-${r.key}`}
                      value={r.title}
                      onChange={(e) => setRows((rs) => rs.map((x) => (x.key === r.key ? { ...x, title: e.target.value } : x)))}
                      className="w-full rounded border border-transparent bg-transparent px-1 py-0.5 text-sm font-medium hover:border-rule focus:border-ink focus:outline-none"
                    />
                    <span className="px-1 text-xs text-muted">{formatDuration(r.durationSec) || "YouTube"}</span>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="btn btn-ghost !min-h-9 !px-2 text-sm" aria-label="Move up">
                      ↑
                    </button>
                    <button type="button" onClick={() => move(i, 1)} disabled={i === rows.length - 1} className="btn btn-ghost !min-h-9 !px-2 text-sm" aria-label="Move down">
                      ↓
                    </button>
                    <button type="button" onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))} className="btn btn-ghost !min-h-9 !px-2" aria-label={`Remove ${r.title}`}>
                      <Icon name="x" size={14} />
                    </button>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState title="No videos yet">Fetched videos appear here. Rename, reorder or remove them before publishing.</EmptyState>
          )}
        </div>
      </form>

      {mine.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="font-display text-2xl font-bold">Your courses</h2>
          <ul className="flex flex-col gap-3">
            {mine.map((c) => (
              <li key={c.id}>
                <Link href={`/courses/${c.id}`} className="sheet flex items-center justify-between gap-3 p-4 hover:bg-paper">
                  <span>
                    <strong className="block font-display text-lg">{c.title}</strong>
                    <span className="text-sm text-muted">
                      {c.subject} · {c.lessons.length} {c.lessons.length === 1 ? "lesson" : "lessons"}
                    </span>
                  </span>
                  <Icon name="arrow" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
