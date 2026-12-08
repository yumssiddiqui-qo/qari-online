"use client";

import { useEffect, useState } from "react";
import { Bookmark, ZoomIn, ZoomOut, BookOpen, Highlighter } from "lucide-react";
import {
  getCachedQuranDataset,
  getQuranBookmarks,
  toggleQuranBookmark,
  type QuranDataset,
  type TajweedRule,
} from "@/lib/quran/cache";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";

function ruleClass(rule: TajweedRule): string {
  switch (rule) {
    case "ghunnah":
      return "tj-ghunnah";
    case "ikhfa":
      return "tj-ikhfa";
    case "idgham":
      return "tj-idgham";
    case "iqlab":
      return "tj-iqlab";
    case "qalqalah":
      return "tj-qalqalah";
    case "madd":
      return "tj-madd";
    default:
      return "";
  }
}

export function QuranViewer({
  surahNumber,
  ayahNumber,
  highlightedWord,
  isTeacher,
  onSyncPosition,
  onHighlightTarget,
}: {
  surahNumber: number;
  ayahNumber: number;
  highlightedWord: { ayah: number; wordIdx: number | null } | null;
  isTeacher: boolean;
  onSyncPosition: (surah: number, ayah: number, page: number) => void;
  onHighlightTarget: (ayah: number, wordIdx: number | null) => void;
}) {
  const [dataset, setDataset] = useState<QuranDataset | null>(null);
  const [fontSize, setFontSize] = useState(28);
  const [viewMode, setViewMode] = useState<"surah" | "page">("surah");
  const [expandedTranslationAyah, setExpandedTranslationAyah] = useState<number | null>(null);
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [showLegend, setShowLegend] = useState(true);

  useEffect(() => {
    getCachedQuranDataset().then(setDataset).catch(() => null);
    getQuranBookmarks().then(setBookmarks).catch(() => null);
  }, []);

  if (!dataset) {
    return (
      <div className="flex h-full items-center justify-center p-8 text-sm text-[var(--muted)]">
        Loading cached Uthmani Mushaf...
      </div>
    );
  }

  const currentSurah =
    dataset.surahs.find((s) => s.number === surahNumber) || dataset.surahs[0];
  const currentAyahObj =
    currentSurah.ayahs.find((a) => a.number === ayahNumber) || currentSurah.ayahs[0];
  const currentPage = currentAyahObj?.page || currentSurah.startPage;

  const visibleAyahs =
    viewMode === "page"
      ? dataset.surahs.flatMap((s) =>
          s.ayahs
            .filter((a) => a.page === currentPage)
            .map((a) => ({ surah: s, ayah: a }))
        )
      : currentSurah.ayahs.map((a) => ({ surah: currentSurah, ayah: a }));

  async function handleBookmark(surahNum: number, ayahNum: number) {
    const key = `${surahNum}:${ayahNum}`;
    const updated = await toggleQuranBookmark(key);
    setBookmarks(updated);
  }

  return (
    <div className="flex h-full flex-col bg-[var(--bg)]">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-[var(--primary)]" />
          <Select
            aria-label="Select Surah"
            value={currentSurah.number}
            onChange={(e) => {
              const nextNum = Number(e.target.value);
              const nextSurah = dataset.surahs.find((s) => s.number === nextNum);
              if (nextSurah) {
                onSyncPosition(nextSurah.number, 1, nextSurah.startPage);
              }
            }}
            className="h-9 w-44 text-xs"
            disabled={!isTeacher}
          >
            {dataset.surahs.map((s) => (
              <option key={s.number} value={s.number}>
                {s.number}. {s.nameEnglish} ({s.nameArabic})
              </option>
            ))}
          </Select>

          <div className="flex rounded-xl border border-[var(--border)] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setViewMode("surah")}
              className={`rounded-lg px-2.5 py-1 font-semibold ${
                viewMode === "surah" ? "bg-[var(--primary)] text-white" : "text-[var(--muted)]"
              }`}
            >
              Surah
            </button>
            <button
              type="button"
              onClick={() => setViewMode("page")}
              className={`rounded-lg px-2.5 py-1 font-semibold ${
                viewMode === "page" ? "bg-[var(--primary)] text-white" : "text-[var(--muted)]"
              }`}
            >
              Page {currentPage}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setFontSize((f) => Math.max(20, f - 2))}
            aria-label="Decrease Quran font size"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </Button>
          <span className="text-xs font-mono w-9 text-center">{fontSize}</span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setFontSize((f) => Math.min(44, f + 2))}
            aria-label="Increase Quran font size"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setShowLegend((v) => !v)}
          >
            Legend
          </Button>
        </div>
      </div>

      {/* Tajweed Legend */}
      {showLegend && (
        <div className="flex flex-wrap items-center gap-3 border-b border-[var(--border)] bg-[var(--surface-alt)]/60 px-4 py-1.5 text-[11px]">
          <span className="font-bold text-[var(--text)]">Tajweed Legend:</span>
          <span className="tj-ghunnah">● Ghunnah</span>
          <span className="tj-ikhfa">● Ikhfa</span>
          <span className="tj-idgham">● Idgham</span>
          <span className="tj-iqlab">● Iqlab</span>
          <span className="tj-qalqalah">● Qalqalah</span>
          <span className="tj-madd">● Madd</span>
          {!isTeacher && (
            <Badge variant="gold" className="ml-auto text-[10px]">
              Synced with Teacher
            </Badge>
          )}
        </div>
      )}

      {/* Ayahs */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
        {visibleAyahs.map(({ surah, ayah }) => {
          const isActiveAyah = surah.number === currentSurah.number && ayah.number === ayahNumber;
          const isHighlightedAyah = highlightedWord?.ayah === ayah.number;
          const bookmarkKey = `${surah.number}:${ayah.number}`;
          const isBookmarked = bookmarks.includes(bookmarkKey);

          const words = ayah.uthmani.split(" ");

          return (
            <div
              key={bookmarkKey}
              className={`rounded-[16px] border p-4 transition-colors ${
                isHighlightedAyah || isActiveAyah
                  ? "border-2 border-[var(--gold)] bg-[var(--gold-soft)]/35"
                  : "border-[var(--border)] bg-[var(--surface)]"
              }`}
            >
              <div className="mb-2 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <Badge variant={isActiveAyah ? "gold" : "green"}>
                    {surah.nameEnglish} {surah.number}:{ayah.number}
                  </Badge>
                  {isTeacher && (
                    <button
                      type="button"
                      onClick={() => {
                        onSyncPosition(surah.number, ayah.number, ayah.page);
                        onHighlightTarget(ayah.number, null);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-[var(--primary-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--primary-dark)] hover:bg-[#c5e8d5]"
                    >
                      <Highlighter className="h-3 w-3" />
                      Focus &amp; Sync
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedTranslationAyah((prev) =>
                        prev === ayah.number ? null : ayah.number
                      )
                    }
                    className="text-xs font-semibold text-[var(--primary)] hover:underline"
                  >
                    {expandedTranslationAyah === ayah.number ? "Hide Translation" : "Tap for Translation"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBookmark(surah.number, ayah.number)}
                    aria-label="Bookmark ayah"
                    className={`p-1 rounded-lg ${
                      isBookmarked ? "text-[var(--gold-dark)]" : "text-[var(--muted)]"
                    }`}
                  >
                    <Bookmark className={`h-4 w-4 ${isBookmarked ? "fill-current" : ""}`} />
                  </button>
                </div>
              </div>

              {/* Tajweed colored line */}
              <div
                onClick={() =>
                  setExpandedTranslationAyah((prev) => (prev === ayah.number ? null : ayah.number))
                }
                className="font-quran cursor-pointer text-right leading-[2.3] text-[var(--text)]"
                style={{ fontSize: `${fontSize}px` }}
                lang="ar"
                dir="rtl"
              >
                {ayah.tajweed.map((seg, idx) => (
                  <span key={idx} className={ruleClass(seg.rule)}>
                    {seg.text}
                  </span>
                ))}
                <span className="mx-2 text-base font-sans text-[var(--gold-dark)]">
                  ﴿{ayah.number}﴾
                </span>
              </div>

              {/* Word-level highlight buttons for teacher */}
              {isTeacher && (
                <div className="mt-2 flex flex-wrap justify-end gap-1.5 border-t border-[var(--border)]/60 pt-2" dir="rtl">
                  {words.map((w, wIdx) => (
                    <button
                      key={wIdx}
                      type="button"
                      onClick={() => onHighlightTarget(ayah.number, wIdx)}
                      className={`rounded-md px-1.5 py-0.5 text-xs transition ${
                        highlightedWord?.ayah === ayah.number && highlightedWord?.wordIdx === wIdx
                          ? "bg-[var(--primary)] text-white font-bold"
                          : "bg-[var(--surface-alt)] text-[var(--text)] hover:bg-[var(--primary-soft)]"
                      }`}
                    >
                      {w}
                    </button>
                  ))}
                </div>
              )}

              {/* Highlighted word callout visible to both teacher & student */}
              {highlightedWord?.ayah === ayah.number &&
                highlightedWord.wordIdx !== null &&
                words[highlightedWord.wordIdx] && (
                  <div className="mt-2 rounded-xl bg-[var(--primary-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--primary-dark)] flex items-center justify-between">
                    <span>Teacher highlighted word:</span>
                    <span className="font-quran text-lg" dir="rtl">
                      {words[highlightedWord.wordIdx]}
                    </span>
                  </div>
                )}

              {expandedTranslationAyah === ayah.number && (
                <p className="mt-3 rounded-xl bg-[var(--surface-alt)] p-3 text-sm text-[var(--text)]">
                  {ayah.translation}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
