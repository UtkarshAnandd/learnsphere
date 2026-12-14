"use client";

// Real backend: Supabase Auth + Postgres + Storage. Tables are in supabase/schema.sql.

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Course, Lesson, NewCourseInput, Progress, Role, Upload, User } from "../types";
import type { Store } from "./types";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const BUCKET = "videos";

let client: SupabaseClient | null = null;
function sb() {
  if (!client) client = createClient(URL_, KEY);
  return client;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
const toLesson = (r: any): Lesson => ({
  id: r.id,
  courseId: r.course_id,
  title: r.title,
  youtubeId: r.youtube_id,
  startSec: r.start_sec,
  videoUrl: r.video_url,
  durationSec: r.duration_sec,
  position: r.position,
});
const toCourse = (r: any): Course => ({
  id: r.id,
  title: r.title,
  subject: r.subject,
  description: r.description ?? "",
  instructor: r.instructor ?? "",
  createdBy: r.created_by,
  createdAt: r.created_at,
  lessons: (r.lessons ?? []).map(toLesson).sort((a: Lesson, b: Lesson) => a.position - b.position),
});
/* eslint-enable @typescript-eslint/no-explicit-any */

async function profileFor(id: string, email: string): Promise<User> {
  const { data } = await sb().from("profiles").select("name, role").eq("id", id).maybeSingle();
  return { id, email, name: data?.name ?? email.split("@")[0], role: (data?.role as Role) ?? "student" };
}

function fail(error: { message: string } | null): asserts error is null {
  if (error) throw new Error(error.message);
}

export const supabaseStore: Store = {
  mode: "supabase",

  async getSessionUser() {
    const { data } = await sb().auth.getSession();
    const u = data.session?.user;
    return u ? profileFor(u.id, u.email ?? "") : null;
  },

  async signIn(email, password) {
    const { data, error } = await sb().auth.signInWithPassword({ email, password });
    fail(error);
    return profileFor(data.user.id, data.user.email ?? email);
  },

  async signUp(name, email, password, role) {
    const { data, error } = await sb().auth.signUp({ email, password, options: { data: { name, role } } });
    fail(error);
    if (!data.session || !data.user) {
      throw new Error("Account created. Confirm your email, then log in. (Or turn off 'Confirm email' in Supabase for the demo.)");
    }
    return { id: data.user.id, name, email, role };
  },

  async signOut() {
    await sb().auth.signOut();
  },

  async listCourses() {
    const { data, error } = await sb().from("courses").select("*, lessons(*)").order("created_at");
    fail(error);
    return (data ?? []).map(toCourse);
  },

  async createCourse(user, input: NewCourseInput) {
    const { data, error } = await sb()
      .from("courses")
      .insert({ title: input.title, subject: input.subject, description: input.description, instructor: user.name, created_by: user.id })
      .select()
      .single();
    fail(error);
    if (input.lessons.length) {
      const rows = input.lessons.map((l, i) => ({
        course_id: data.id,
        title: l.title,
        youtube_id: l.youtubeId ?? null,
        start_sec: l.startSec ?? null,
        video_url: l.videoUrl ?? null,
        duration_sec: l.durationSec ?? null,
        position: i,
      }));
      const res = await sb().from("lessons").insert(rows).select();
      fail(res.error);
      return toCourse({ ...data, lessons: res.data });
    }
    return toCourse({ ...data, lessons: [] });
  },

  async listProgress(user) {
    const { data, error } = await sb().from("progress").select("*").eq("user_id", user.id);
    fail(error);
    return (data ?? []).map((r) => ({
      lessonId: r.lesson_id,
      courseId: r.course_id,
      completed: r.completed,
      rating: r.rating,
      updatedAt: r.updated_at,
    }));
  },

  async saveProgress(user, p: Progress) {
    const { error } = await sb().from("progress").upsert(
      { user_id: user.id, lesson_id: p.lessonId, course_id: p.courseId, completed: p.completed, rating: p.rating, updated_at: p.updatedAt },
      { onConflict: "user_id,lesson_id" },
    );
    fail(error);
  },

  async listUploads(user) {
    const { data, error } = await sb().from("uploads").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
    fail(error);
    return (data ?? []).map(
      (r): Upload => ({ id: r.id, title: r.title, subject: r.subject, videoUrl: r.video_url, size: r.size, courseId: r.course_id, createdAt: r.created_at }),
    );
  },

  async uploadVideo(user, input, onProgress) {
    const safe = input.file.name.replace(/[^A-Za-z0-9._-]/g, "_").slice(-80);
    const path = `${user.id}/${Date.now()}-${safe}`;
    const { data: s } = await sb().auth.getSession();
    const token = s.session?.access_token;
    if (!token) throw new Error("Your session expired. Log in again.");

    // XHR straight to Supabase Storage, so we get a real progress bar and the file never touches our server.
    try {
      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", `${URL_}/storage/v1/object/${BUCKET}/${path}`);
        xhr.setRequestHeader("Authorization", `Bearer ${token}`);
        xhr.setRequestHeader("apikey", KEY);
        xhr.setRequestHeader("x-upsert", "false");
        xhr.setRequestHeader("Content-Type", input.file.type || "video/mp4");
        xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
        xhr.onload = () => (xhr.status < 300 ? resolve() : reject(new Error(parseStorageError(xhr.responseText))));
        xhr.onerror = () => reject(new Error("Network error while uploading."));
        xhr.send(input.file);
      });
    } catch (e) {
      // Fallback: the SDK upload (no progress events).
      const { error } = await sb().storage.from(BUCKET).upload(path, input.file, { contentType: input.file.type });
      if (error) throw new Error(error.message || (e as Error).message);
      onProgress(100);
    }

    const videoUrl = sb().storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
    let courseId: string | null = null;
    const lesson = { title: input.title, video_url: videoUrl };
    if (input.newCourseTitle) {
      const c = await supabaseStore.createCourse(user, {
        title: input.newCourseTitle,
        subject: input.subject,
        description: `Recorded lessons by ${user.name}.`,
        lessons: [{ title: input.title, videoUrl }],
      });
      courseId = c.id;
    } else if (input.courseId) {
      const { count } = await sb().from("lessons").select("id", { count: "exact", head: true }).eq("course_id", input.courseId);
      const { error } = await sb().from("lessons").insert({ ...lesson, course_id: input.courseId, position: count ?? 0 });
      fail(error);
      courseId = input.courseId;
    }

    const { data, error } = await sb()
      .from("uploads")
      .insert({ user_id: user.id, title: input.title, subject: input.subject, video_url: videoUrl, size: input.file.size, course_id: courseId })
      .select()
      .single();
    fail(error);
    return { id: data.id, title: data.title, subject: data.subject, videoUrl, size: data.size, courseId, createdAt: data.created_at };
  },

  async resolveVideoUrl(url) {
    return url;
  },
};

function parseStorageError(text: string) {
  try {
    const j = JSON.parse(text);
    if (/exceeded|too large|maximum/i.test(j.message ?? j.error ?? "")) return "File is larger than the storage limit (50 MB on Supabase free).";
    return j.message ?? j.error ?? "Upload failed.";
  } catch {
    return "Upload failed.";
  }
}
