export type Role = "student" | "tutor";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface Lesson {
  id: string;
  courseId: string;
  title: string;
  /** YouTube video id, when the lesson is a YouTube video */
  youtubeId?: string | null;
  /** Start offset in seconds (lets one long YouTube video become several lessons) */
  startSec?: number | null;
  /** URL of an uploaded video (Supabase public URL, or "idb:<id>" in demo mode) */
  videoUrl?: string | null;
  durationSec?: number | null;
  position: number;
}

export interface Course {
  id: string;
  title: string;
  subject: string;
  description: string;
  instructor: string;
  createdBy?: string | null;
  createdAt: string;
  lessons: Lesson[];
}

export interface Progress {
  lessonId: string;
  courseId: string;
  completed: boolean;
  /** Self-rated understanding, 1 (lost) – 5 (nailed it) */
  rating: number | null;
  updatedAt: string;
}

export interface Upload {
  id: string;
  title: string;
  subject: string;
  videoUrl: string;
  size: number;
  courseId?: string | null;
  createdAt: string;
}

export interface NewLessonInput {
  title: string;
  youtubeId?: string | null;
  startSec?: number | null;
  videoUrl?: string | null;
  durationSec?: number | null;
}

export interface NewCourseInput {
  title: string;
  subject: string;
  description: string;
  lessons: NewLessonInput[];
}

export interface UploadInput {
  file: File;
  title: string;
  subject: string;
  /** Attach to an existing course id, or create a new course with this title */
  courseId?: string | null;
  newCourseTitle?: string | null;
}

export const SUBJECTS = [
  "Programming",
  "Web Development",
  "Database",
  "Computer Science",
  "Design",
  "Mathematics",
  "Other",
] as const;

export const RATING_LABELS: Record<number, string> = {
  1: "Lost",
  2: "Shaky",
  3: "Okay",
  4: "Good",
  5: "Nailed it",
};
