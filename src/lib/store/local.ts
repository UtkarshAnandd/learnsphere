"use client";

// Demo mode: everything lives in this browser (localStorage + IndexedDB for video files).
// Used automatically when Supabase keys are not set, so the app always runs.

import { SEED_COURSES } from "../seed";
import type { Course, NewCourseInput, Progress, Role, Upload, UploadInput, User } from "../types";
import type { Store } from "./types";

const K = {
  users: "ls:users",
  session: "ls:session",
  courses: "ls:courses",
  progress: (uid: string) => `ls:progress:${uid}`,
  uploads: (uid: string) => `ls:uploads:${uid}`,
};

function read<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
}
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);

// ---------- IndexedDB for video blobs ----------
function idb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("learnsphere", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("videos");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function idbPut(id: string, blob: Blob) {
  const db = await idb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction("videos", "readwrite");
    tx.objectStore("videos").put(blob, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
async function idbGet(id: string): Promise<Blob | undefined> {
  const db = await idb();
  return new Promise((resolve, reject) => {
    const req = db.transaction("videos").objectStore("videos").get(id);
    req.onsuccess = () => resolve(req.result as Blob | undefined);
    req.onerror = () => reject(req.error);
  });
}

type StoredUser = User & { password: string };
const objectUrls = new Map<string, string>();

export const localStore: Store = {
  mode: "local",

  async getSessionUser() {
    return read<User | null>(K.session, null);
  },

  async signIn(email, password) {
    const users = read<StoredUser[]>(K.users, []);
    const u = users.find((x) => x.email.toLowerCase() === email.toLowerCase());
    if (!u || u.password !== password) throw new Error("Wrong email or password.");
    const user: User = { id: u.id, name: u.name, email: u.email, role: u.role };
    write(K.session, user);
    return user;
  },

  async signUp(name: string, email: string, password: string, role: Role) {
    const users = read<StoredUser[]>(K.users, []);
    if (users.some((x) => x.email.toLowerCase() === email.toLowerCase())) {
      throw new Error("An account with this email already exists. Log in instead.");
    }
    // Demo mode only: stored in this browser, not secure. Supabase mode handles real auth.
    const u: StoredUser = { id: uid(), name, email, role, password };
    write(K.users, [...users, u]);
    const user: User = { id: u.id, name, email, role };
    write(K.session, user);
    return user;
  },

  async signOut() {
    localStorage.removeItem(K.session);
  },

  async listCourses() {
    const mine = read<Course[]>(K.courses, []);
    return [...SEED_COURSES, ...mine];
  },

  async createCourse(user: User, input: NewCourseInput) {
    const id = uid();
    const course: Course = {
      id,
      title: input.title,
      subject: input.subject,
      description: input.description,
      instructor: user.name,
      createdBy: user.id,
      createdAt: new Date().toISOString(),
      lessons: input.lessons.map((l, i) => ({ ...l, id: uid(), courseId: id, position: i })),
    };
    write(K.courses, [...read<Course[]>(K.courses, []), course]);
    return course;
  },

  async listProgress(user) {
    return read<Progress[]>(K.progress(user.id), []);
  },

  async saveProgress(user, p) {
    const all = read<Progress[]>(K.progress(user.id), []).filter((x) => x.lessonId !== p.lessonId);
    write(K.progress(user.id), [...all, p]);
  },

  async listUploads(user) {
    return read<Upload[]>(K.uploads(user.id), []).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async uploadVideo(user, input, onProgress) {
    const id = uid();
    // Read the file in so the progress bar reflects real work, then store the blob.
    const blob = await new Promise<Blob>((resolve, reject) => {
      const reader = new FileReader();
      reader.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 90));
      reader.onload = () => resolve(new Blob([reader.result as ArrayBuffer], { type: input.file.type }));
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(input.file);
    });
    try {
      await idbPut(id, blob);
    } catch {
      throw new Error("This browser ran out of storage space. Try a smaller video.");
    }
    onProgress(100);
    const videoUrl = `idb:${id}`;
    const courseId = await attachToCourse(user, input, videoUrl);
    const upload: Upload = {
      id,
      title: input.title,
      subject: input.subject,
      videoUrl,
      size: input.file.size,
      courseId,
      createdAt: new Date().toISOString(),
    };
    write(K.uploads(user.id), [...read<Upload[]>(K.uploads(user.id), []), upload]);
    return upload;
  },

  async resolveVideoUrl(url) {
    if (!url.startsWith("idb:")) return url;
    const id = url.slice(4);
    if (objectUrls.has(id)) return objectUrls.get(id)!;
    const blob = await idbGet(id);
    if (!blob) throw new Error("This video is no longer stored in this browser.");
    const objectUrl = URL.createObjectURL(blob);
    objectUrls.set(id, objectUrl);
    return objectUrl;
  },
};

async function attachToCourse(user: User, input: UploadInput, videoUrl: string): Promise<string | null> {
  const lesson = { title: input.title, videoUrl, youtubeId: null, startSec: null, durationSec: null };
  if (input.newCourseTitle) {
    const c = await localStore.createCourse(user, {
      title: input.newCourseTitle,
      subject: input.subject,
      description: `Recorded lessons by ${user.name}.`,
      lessons: [lesson],
    });
    return c.id;
  }
  if (input.courseId) {
    const courses = read<Course[]>(K.courses, []);
    const c = courses.find((x) => x.id === input.courseId && x.createdBy === user.id);
    if (!c) return null;
    c.lessons.push({ ...lesson, id: uid(), courseId: c.id, position: c.lessons.length });
    write(K.courses, courses);
    return c.id;
  }
  return null;
}
