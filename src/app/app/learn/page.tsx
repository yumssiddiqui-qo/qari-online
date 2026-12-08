"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, CloudUpload, Volume2, BookOpenCheck } from "lucide-react";
import {
  getCachedTajweedCourse,
  getLocalLearnProgress,
  saveLocalLessonProgress,
  syncLearnProgressToServer,
  type LocalLessonProgress,
  type TajweedLesson,
} from "@/lib/learn/offline-store";
import { Card, ProgressBar, NoticeBox } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function LearnTajweedPage() {
  const [lessons, setLessons] = useState<TajweedLesson[]>([]);
  const [activeLesson, setActiveLesson] = useState<TajweedLesson | null>(null);
  const [progress, setProgress] = useState<Record<string, LocalLessonProgress>>({});
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [matchRevealed, setMatchRevealed] = useState<Record<string, boolean>>({});
  const [statusMsg, setStatusMsg] = useState("");

  useEffect(() => {
    Promise.all([getCachedTajweedCourse(), getLocalLearnProgress()])
      .then(([course, prog]) => {
        setLessons(course.lessons);
        setActiveLesson(course.lessons[0] || null);
        setProgress(prog);
      })
      .catch(() => null);

    const onOnline = () => {
      syncLearnProgressToServer()
        .then((n) => {
          if (n > 0) {
            setStatusMsg(`Back online! Synced ${n} completed lesson(s) to Supabase.`);
            getLocalLearnProgress().then(setProgress);
          }
        })
        .catch(() => null);
    };

    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, []);

  function speakArabic(text: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "ar-SA";
    utter.rate = 0.85;
    window.speechSynthesis.speak(utter);
  }

  async function completeLesson(lesson: TajweedLesson) {
    let correct = 0;
    let total = 0;
    for (const ex of lesson.exercises) {
      if (ex.type === "MATCH") {
        total += 1;
        if (matchRevealed[ex.id]) correct += 1;
      } else if (typeof ex.correctIndex === "number") {
        total += 1;
        if (selectedAnswers[ex.id] === ex.correctIndex) correct += 1;
      }
    }
    const score = total > 0 ? Math.round((correct / total) * 100) : 100;
    const entry = await saveLocalLessonProgress(lesson.id, score);
    setProgress((prev) => ({ ...prev, [lesson.id]: entry }));

    const synced = await syncLearnProgressToServer().catch(() => 0);
    setStatusMsg(
      synced > 0
        ? `Lesson saved & synced (${score}%).`
        : `Saved locally offline (${score}%). Will sync automatically when online.`
    );
  }

  const completedCount = Object.values(progress).filter((p) => p.completed).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge variant="gold">Offline-First Course</Badge>
          <h1 className="mt-2 text-2xl font-extrabold text-[var(--primary-dark)]">
            Tajweed Basics &amp; Makhārij Interactive Course
          </h1>
          <p className="text-sm text-[var(--muted)]">
            Cached in IndexedDB for offline study. Progress saves locally first and syncs when online.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={async () => {
            const n = await syncLearnProgressToServer();
            setStatusMsg(n > 0 ? `Synced ${n} lesson(s).` : "All local progress is already synced.");
            setProgress(await getLocalLearnProgress());
          }}
        >
          <CloudUpload className="h-4 w-4" />
          Sync Progress
        </Button>
      </div>

      <Card className="p-5">
        <ProgressBar
          value={completedCount}
          max={lessons.length || 8}
          label={`Course Mastery (${completedCount}/${lessons.length} modules)`}
        />
      </Card>

      {statusMsg && <NoticeBox variant="success">{statusMsg}</NoticeBox>}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4 space-y-2">
          {lessons.map((l) => {
            const p = progress[l.id];
            return (
              <button
                key={l.id}
                type="button"
                onClick={() => setActiveLesson(l)}
                className={`w-full rounded-[16px] border p-4 text-left transition ${
                  activeLesson?.id === l.id
                    ? "border-2 border-[var(--primary)] bg-[var(--primary-soft)]/50"
                    : "border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-alt)]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[var(--primary)]">
                    Lesson {l.order}
                  </span>
                  {p?.completed && (
                    <Badge variant="green">
                      <CheckCircle2 className="h-3 w-3" />
                      {p.score}%
                    </Badge>
                  )}
                </div>
                <p className="mt-1 text-sm font-bold text-[var(--text)]">{l.title}</p>
              </button>
            );
          })}
        </div>

        {activeLesson && (
          <Card className="lg:col-span-8 p-6 space-y-5">
            <div>
              <h2 className="text-xl font-extrabold text-[var(--primary-dark)]">
                {activeLesson.title}
              </h2>
              <p className="mt-1 text-sm text-[var(--muted)]">{activeLesson.summary}</p>
            </div>

            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-5 space-y-3">
              <div className="flex flex-wrap gap-3 justify-end" dir="rtl">
                {activeLesson.arabicExamples.map((ex) => (
                  <button
                    key={ex}
                    type="button"
                    onClick={() => speakArabic(ex)}
                    className="rounded-xl bg-[var(--surface)] border border-[var(--border)] px-4 py-2 font-quran text-2xl text-[var(--primary-dark)] hover:border-[var(--primary)]"
                  >
                    {ex}
                  </button>
                ))}
              </div>
              <p className="text-xs font-semibold text-[var(--gold-dark)]">
                Key Rule: {activeLesson.keyRule}
              </p>
            </div>

            <div className="space-y-4">
              <h3 className="text-base font-bold flex items-center gap-2">
                <BookOpenCheck className="h-4 w-4 text-[var(--primary)]" />
                Practice Exercises
              </h3>

              {activeLesson.exercises.map((ex) => (
                <div key={ex.id} className="rounded-xl border border-[var(--border)] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold">{ex.prompt}</p>
                    <Badge variant="gray">{ex.type}</Badge>
                  </div>

                  {ex.type === "LISTEN_CHOOSE" && ex.speechText && (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => speakArabic(ex.speechText!)}
                    >
                      <Volume2 className="h-4 w-4" />
                      Play Arabic Prompt
                    </Button>
                  )}

                  {ex.type === "MATCH" && ex.pairs ? (
                    <div className="space-y-2">
                      {ex.pairs.map((pair, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between rounded-xl bg-[var(--surface-alt)] px-4 py-2.5 text-sm"
                        >
                          <span className="font-quran text-xl font-bold text-[var(--primary-dark)]">
                            {pair.left}
                          </span>
                          <span>→ {matchRevealed[ex.id] ? pair.right : "Tap Verify Match below"}</span>
                        </div>
                      ))}
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setMatchRevealed((prev) => ({ ...prev, [ex.id]: true }))
                        }
                      >
                        Check &amp; Reveal Matches
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {(ex.options || []).map((opt, idx) => (
                        <label
                          key={opt}
                          className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-sm cursor-pointer ${
                            selectedAnswers[ex.id] === idx
                              ? "border-[var(--primary)] bg-[var(--primary-soft)]/50 font-semibold"
                              : "border-[var(--border)]"
                          }`}
                        >
                          <input
                            type="radio"
                            name={ex.id}
                            checked={selectedAnswers[ex.id] === idx}
                            onChange={() =>
                              setSelectedAnswers((prev) => ({ ...prev, [ex.id]: idx }))
                            }
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <Button
              type="button"
              variant="primary"
              size="lg"
              onClick={() => completeLesson(activeLesson)}
            >
              Complete &amp; Save Lesson Progress
            </Button>
          </Card>
        )}
      </div>
    </div>
  );
}
