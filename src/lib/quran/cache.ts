"use client";

import { openDB, type IDBPDatabase } from "idb";

export const QURAN_DATA_VERSION = "2026.12.v1";
const DB_NAME = "qari-online-cache";
const DB_VERSION = 1;

export type TajweedRule = "ghunnah" | "ikhfa" | "idgham" | "iqlab" | "qalqalah" | "madd" | null;

export interface QuranSegment {
  text: string;
  rule: TajweedRule;
}

export interface QuranAyah {
  number: number;
  page: number;
  uthmani: string;
  translation: string;
  tajweed: QuranSegment[];
}

export interface QuranSurah {
  number: number;
  nameArabic: string;
  nameEnglish: string;
  startPage: number;
  ayahCount: number;
  ayahs: QuranAyah[];
}

export interface QuranDataset {
  version: string;
  surahs: QuranSurah[];
}

async function getDb(): Promise<IDBPDatabase> {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains("quran")) {
        db.createObjectStore("quran");
      }
      if (!db.objectStoreNames.contains("bookmarks")) {
        db.createObjectStore("bookmarks");
      }
      if (!db.objectStoreNames.contains("learn_lessons")) {
        db.createObjectStore("learn_lessons");
      }
      if (!db.objectStoreNames.contains("learn_progress")) {
        db.createObjectStore("learn_progress");
      }
    },
  });
}

export async function getCachedQuranDataset(): Promise<QuranDataset> {
  const db = await getDb();
  const cached = (await db.get("quran", "dataset")) as QuranDataset | undefined;

  if (cached && cached.version === QURAN_DATA_VERSION) {
    return cached;
  }

  const res = await fetch("/data/quran-uthmani.json", { cache: "force-cache" });
  if (!res.ok) {
    if (cached) return cached;
    throw new Error("Could not load bundled Quran data");
  }

  const fresh = (await res.json()) as QuranDataset;
  await db.put("quran", fresh, "dataset");
  return fresh;
}

export async function getQuranBookmarks(): Promise<string[]> {
  try {
    const db = await getDb();
    return ((await db.get("bookmarks", "keys")) as string[]) || [];
  } catch {
    return [];
  }
}

export async function toggleQuranBookmark(key: string): Promise<string[]> {
  const db = await getDb();
  const current = ((await db.get("bookmarks", "keys")) as string[]) || [];
  const next = current.includes(key)
    ? current.filter((k) => k !== key)
    : [...current, key];
  await db.put("bookmarks", next, "keys");
  return next;
}
