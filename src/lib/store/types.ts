import type { Course, NewCourseInput, Progress, Role, Upload, UploadInput, User } from "../types";

/** One data layer, two backends: Supabase (real) and the browser (demo mode). */
export interface Store {
  mode: "supabase" | "local";
  getSessionUser(): Promise<User | null>;
  signIn(email: string, password: string): Promise<User>;
  signUp(name: string, email: string, password: string, role: Role): Promise<User>;
  signOut(): Promise<void>;
  listCourses(): Promise<Course[]>;
  createCourse(user: User, input: NewCourseInput): Promise<Course>;
  listProgress(user: User): Promise<Progress[]>;
  saveProgress(user: User, p: Progress): Promise<void>;
  listUploads(user: User): Promise<Upload[]>;
  uploadVideo(user: User, input: UploadInput, onProgress: (pct: number) => void): Promise<Upload>;
  /** Turns a stored video URL into something a <video> tag can play */
  resolveVideoUrl(url: string): Promise<string>;
}

export const MAX_UPLOAD_MB = Number(process.env.NEXT_PUBLIC_MAX_UPLOAD_MB ?? 50);
