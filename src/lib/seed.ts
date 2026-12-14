import type { Course } from "./types";

// Starter catalogue. Every video id below is a public freeCodeCamp.org course on YouTube.
// Long videos are split into lessons with start offsets (startSec).
// The same rows are inserted into Supabase by supabase/schema.sql.

const created = "2026-12-01T00:00:00.000Z";

export const SEED_COURSES: Course[] = [
  {
    id: "11111111-1111-4111-8111-000000000001",
    title: "Complete Web Development",
    subject: "Web Development",
    description: "HTML, CSS and JavaScript, from your first tag to interactive pages.",
    instructor: "freeCodeCamp.org",
    createdBy: null,
    createdAt: created,
    lessons: [
      { id: "22222222-2222-4222-8222-000000000101", courseId: "11111111-1111-4111-8111-000000000001", position: 0, title: "HTML from scratch", youtubeId: "mU6anWqZJcc", startSec: 0, durationSec: 11763 },
      { id: "22222222-2222-4222-8222-000000000102", courseId: "11111111-1111-4111-8111-000000000001", position: 1, title: "Introduction to CSS", youtubeId: "mU6anWqZJcc", startSec: 11763, durationSec: 1694 },
      { id: "22222222-2222-4222-8222-000000000103", courseId: "11111111-1111-4111-8111-000000000001", position: 2, title: "CSS syntax and beyond", youtubeId: "mU6anWqZJcc", startSec: 13457, durationSec: 27995 },
      { id: "22222222-2222-4222-8222-000000000104", courseId: "11111111-1111-4111-8111-000000000001", position: 3, title: "JavaScript full course", youtubeId: "PkZNo7MFNFg", startSec: 0, durationSec: null },
    ],
  },
  {
    id: "11111111-1111-4111-8111-000000000002",
    title: "Python Programming",
    subject: "Programming",
    description: "Start programming with Python: variables, functions, classes and small projects.",
    instructor: "freeCodeCamp.org",
    createdBy: null,
    createdAt: created,
    lessons: [
      { id: "22222222-2222-4222-8222-000000000201", courseId: "11111111-1111-4111-8111-000000000002", position: 0, title: "Learn Python: full course", youtubeId: "rfscVS0vtbw", startSec: 0, durationSec: 16012 },
    ],
  },
  {
    id: "11111111-1111-4111-8111-000000000003",
    title: "Database Management System",
    subject: "Database",
    description: "DBMS concepts, SQL queries, keys and database design with ER diagrams.",
    instructor: "freeCodeCamp.org",
    createdBy: null,
    createdAt: created,
    lessons: [
      { id: "22222222-2222-4222-8222-000000000301", courseId: "11111111-1111-4111-8111-000000000003", position: 0, title: "SQL and databases", youtubeId: "HXV3zeQKqGY", startSec: 0, durationSec: 14153 },
      { id: "22222222-2222-4222-8222-000000000302", courseId: "11111111-1111-4111-8111-000000000003", position: 1, title: "Designing an ER diagram", youtubeId: "HXV3zeQKqGY", startSec: 14153, durationSec: 761 },
      { id: "22222222-2222-4222-8222-000000000303", courseId: "11111111-1111-4111-8111-000000000003", position: 2, title: "Converting ER diagrams to schemas", youtubeId: "HXV3zeQKqGY", startSec: 14914, durationSec: 725 },
    ],
  },
  {
    id: "11111111-1111-4111-8111-000000000004",
    title: "Java Programming",
    subject: "Programming",
    description: "Java basics and object-oriented programming, with live coding sessions.",
    instructor: "freeCodeCamp.org",
    createdBy: null,
    createdAt: created,
    lessons: [
      { id: "22222222-2222-4222-8222-000000000401", courseId: "11111111-1111-4111-8111-000000000004", position: 0, title: "Basic Java keywords explained", youtubeId: "grEKMHGYyns", startSec: 0, durationSec: 1319 },
      { id: "22222222-2222-4222-8222-000000000402", courseId: "11111111-1111-4111-8111-000000000004", position: 1, title: "Keywords: coding session", youtubeId: "grEKMHGYyns", startSec: 1319, durationSec: 33033 },
    ],
  },
  {
    id: "11111111-1111-4111-8111-000000000005",
    title: "Data Structures and Algorithms",
    subject: "Computer Science",
    description: "What algorithms and data structures are, how to measure them, and how to use them.",
    instructor: "freeCodeCamp.org",
    createdBy: null,
    createdAt: created,
    lessons: [
      { id: "22222222-2222-4222-8222-000000000501", courseId: "11111111-1111-4111-8111-000000000005", position: 0, title: "Introduction to algorithms", youtubeId: "8hly31xKli0", startSec: 0, durationSec: 7064 },
      { id: "22222222-2222-4222-8222-000000000502", courseId: "11111111-1111-4111-8111-000000000005", position: 1, title: "Introduction to data structures", youtubeId: "8hly31xKli0", startSec: 7064, durationSec: 12264 },
    ],
  },
];
