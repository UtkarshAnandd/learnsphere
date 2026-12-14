"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { store } from "@/lib/store";
import type { Course, NewCourseInput, Progress, Role, Upload, UploadInput, User } from "@/lib/types";

interface AppState {
  ready: boolean;
  mode: "supabase" | "local";
  user: User | null;
  courses: Course[];
  progress: Progress[];
  uploads: Upload[];
  error: string | null;
  login(email: string, password: string): Promise<void>;
  signup(name: string, email: string, password: string, role: Role): Promise<void>;
  logout(): Promise<void>;
  setLessonProgress(courseId: string, lessonId: string, patch: Partial<Pick<Progress, "completed" | "rating">>): Promise<void>;
  createCourse(input: NewCourseInput): Promise<Course>;
  uploadVideo(input: UploadInput, onProgress: (pct: number) => void): Promise<Upload>;
  resolveVideoUrl(url: string): Promise<string>;
}

const Ctx = createContext<AppState | null>(null);

export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp must be used inside <AppProvider>");
  return v;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [progress, setProgress] = useState<Progress[]>([]);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [error, setError] = useState<string | null>(null);

  const loadFor = useCallback(async (u: User | null) => {
    setUser(u);
    if (!u) {
      setProgress([]);
      setUploads([]);
      return;
    }
    // Load everything in parallel once; pages then render instantly from memory.
    const [c, p, up] = await Promise.all([store.listCourses(), store.listProgress(u), store.listUploads(u)]);
    setCourses(c);
    setProgress(p);
    setUploads(up);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const u = await store.getSessionUser();
        if (u) await loadFor(u);
        else setCourses(await store.listCourses().catch(() => []));
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setReady(true);
      }
    })();
  }, [loadFor]);

  const value = useMemo<AppState>(
    () => ({
      ready,
      mode: store.mode,
      user,
      courses,
      progress,
      uploads,
      error,
      async login(email, password) {
        await loadFor(await store.signIn(email, password));
      },
      async signup(name, email, password, role) {
        await loadFor(await store.signUp(name, email, password, role));
      },
      async logout() {
        await store.signOut();
        await loadFor(null);
      },
      async setLessonProgress(courseId, lessonId, patch) {
        if (!user) return;
        const prev = progress.find((p) => p.lessonId === lessonId);
        const next: Progress = {
          lessonId,
          courseId,
          completed: patch.completed ?? prev?.completed ?? false,
          rating: patch.rating !== undefined ? patch.rating : (prev?.rating ?? null),
          updatedAt: new Date().toISOString(),
        };
        // Optimistic: the UI updates immediately, the save happens in the background.
        setProgress((ps) => [...ps.filter((p) => p.lessonId !== lessonId), next]);
        try {
          await store.saveProgress(user, next);
        } catch (e) {
          setProgress((ps) => [...ps.filter((p) => p.lessonId !== lessonId), ...(prev ? [prev] : [])]);
          throw e;
        }
      },
      async createCourse(input) {
        if (!user) throw new Error("Log in first.");
        const c = await store.createCourse(user, input);
        setCourses((cs) => [...cs, c]);
        return c;
      },
      async uploadVideo(input, onProgress) {
        if (!user) throw new Error("Log in first.");
        const up = await store.uploadVideo(user, input, onProgress);
        setUploads((u) => [up, ...u]);
        if (up.courseId) setCourses(await store.listCourses());
        return up;
      },
      resolveVideoUrl: (url) => store.resolveVideoUrl(url),
    }),
    [ready, user, courses, progress, uploads, error, loadFor],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
