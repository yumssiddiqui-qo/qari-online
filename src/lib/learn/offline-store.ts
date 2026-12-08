"use client";

import { openDB } from "idb";

const DB_NAME = "qari-online-cache";
const DB_VERSION = 1;
const COURSE_VERSION = "2026.12.v1";

export interface TajweedExercise {
  id: string;
  type: "MCQ" | "MATCH" | "LISTEN_CHOOSE";
  prompt: string;
  speechText?: string;
  options?: string[];
  correctIndex?: number;
  pairs?: { left: string; right: string }[];
}

export interface TajweedLesson {
  id: string;
  order: number;
  title: string;
  summary: string;
  arabicExamples: string[];
  keyRule: string;
  exercises: TajweedExercise[];
}

export interface TajweedCourseData {
  version: string;
  lessons: TajweedLesson[];
}

export interface LocalLessonProgress {
  lessonId: string;
  completed: boolean;
  score: number;
  synced: boolean;
  updatedAt: string;
}

async function getLearnDb() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains("quran")) db.createObjectStore("quran");
      if (!db.objectStoreNames.contains("bookmarks")) db.createObjectStore("bookmarks");
      if (!db.objectStoreNames.contains("learn_lessons")) db.createObjectStore("learn_lessons");
      if (!db.objectStoreNames.contains("learn_progress")) db.createObjectStore("learn_progress");
    },
  });
}

export async function getCachedTajweedCourse(): Promise<TajweedCourseData> {
  const db = await getLearnDb();
  const cached = (await db.get("learn_lessons", "course")) as TajweedCourseData | undefined;
  if (cached && cached.version === COURSE_VERSION) {
    return cached;
  }

  const res = await fetch("/data/tajweed-course.json", { cache: "force-cache" });
  if (!res.ok) {
    if (cached) return cached;
    throw new Error("Failed to load Tajweed course");
  }
  const fresh = (await res.json()) as TajweedCourseData;
  await db.put("learn_lessons", fresh, "course");
  return fresh;
}

export async function getLocalLearnProgress(): Promise<Record<string, LocalLessonProgress>> {
  const db = await getLearnDb();
  const keys = await db.getAllKeys("learn_progress");
  const out: Record<string, LocalLessonProgress> = {};
  for (const k of keys) {
    const val = (await db.get("learn_progress", k)) as LocalLessonProgress | undefined;
    if (val) out[String(k)] = val;
  }
  return out;
}

export async function saveLocalLessonProgress(
  lessonId: string,
  score: number
): Promise<LocalLessonProgress> {
  const db = await getLearnDb();
  const entry: LocalLessonProgress = {
    lessonId,
    completed: true,
    score,
    synced: false,
    updatedAt: new Date().toISOString(),
  };
  await db.put("learn_progress", entry, lessonId);
  return entry;
}

export async function syncLearnProgressToServer(): Promise<number> {
  if (typeof navigator !== "undefined" && !navigator.onLine) return 0;
  const db = await getLearnDb();
  const all = await getLocalLearnProgress();
  const unsynced = Object.values(all).filter((p) => !p.synced);
  if (unsynced.length === 0) return 0;

  const res = await fetch("/api/learn/sync", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items: unsynced }),
  });

  if (!res.ok) return 0;
  for (const item of unsynced) {
    await db.put("learn_progress", { ...item, synced: true }, item.lessonId);
  }
  return unsynced.length;
}
