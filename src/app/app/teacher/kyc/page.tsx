"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Square, Timer, Volume2, CheckCircle2 } from "lucide-react";
import { Card, NoticeBox } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface KycQuestionClient {
  id: string;
  question_type: "AUDIO_RECITATION" | "PRONUNCIATION_MCQ" | "TAJWEED_MCQ";
  topic: string;
  prompt_en: string;
  arabic_text?: string;
  highlighted_segment?: string;
  audio_sample_url?: string;
  options?: { id: string; label: string }[];
}

export default function TeacherKycPage() {
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [attemptNumber, setAttemptNumber] = useState(1);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(480);
  const [questions, setQuestions] = useState<KycQuestionClient[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  // MediaRecorder state
  const [recording, setRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  const [error, setError] = useState("");
  const [submittedResult, setSubmittedResult] = useState<{
    mcqScore: number;
    mcqTotal: number;
    status: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!expiresAt || submittedResult) return;
    const timer = setInterval(() => {
      const diff = Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000));
      setSecondsLeft(diff);
    }, 1000);
    return () => clearInterval(timer);
  }, [expiresAt, submittedResult]);

  async function startExam() {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/teacher/kyc/start", { method: "POST" });
      const data = (await res.json()) as {
        error?: string;
        attemptId?: string;
        attemptNumber?: number;
        expiresAt?: string;
        questions?: KycQuestionClient[];
      };
      if (!res.ok) {
        setError(data.error || "Could not start KYC exam.");
        setLoading(false);
        return;
      }
      setAttemptId(data.attemptId || null);
      setAttemptNumber(data.attemptNumber || 1);
      setExpiresAt(data.expiresAt || null);
      setQuestions(data.questions || []);
    } catch {
      setError("Network error starting KYC exam.");
    } finally {
      setLoading(false);
    }
  }

  async function startRecording() {
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setError("Microphone access is required to record your Quran recitation.");
    }
  }

  function stopRecording() {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  }

  async function submitExam(e: React.FormEvent) {
    e.preventDefault();
    if (!attemptId) return;
    setError("");
    setLoading(true);

    try {
      const fd = new FormData();
      fd.append("attemptId", attemptId);
      fd.append("answers", JSON.stringify(answers));
      if (audioBlob) {
        fd.append("audio", audioBlob, "recitation.webm");
      }

      const res = await fetch("/api/teacher/kyc/submit", { method: "POST", body: fd });
      const data = (await res.json()) as {
        error?: string;
        mcqScore?: number;
        mcqTotal?: number;
        status?: string;
      };
      if (!res.ok) {
        setError(data.error || "Submission failed");
        setLoading(false);
        return;
      }

      setSubmittedResult({
        mcqScore: data.mcqScore ?? 0,
        mcqTotal: data.mcqTotal ?? 4,
        status: data.status || "KYC_REVIEW",
      });
    } catch {
      setError("Error submitting KYC assessment.");
    } finally {
      setLoading(false);
    }
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge variant="gold">Teacher KYC Assessment</Badge>
          <h1 className="mt-2 text-2xl font-extrabold text-[var(--primary-dark)]">
            Tajweed &amp; Live Recitation Check
          </h1>
          <p className="text-sm text-[var(--muted)]">
            5 randomized items • Designed to complete in ~2 minutes (8-minute hard limit) • Max 3 attempts (1 per 24h)
          </p>
        </div>
        {attemptId && !submittedResult && (
          <div className="flex items-center gap-2 rounded-2xl bg-[var(--primary-dark)] px-4 py-2 text-white font-mono text-lg font-bold">
            <Timer className="h-5 w-5 text-[var(--gold)]" />
            {mm}:{ss}
          </div>
        )}
      </div>

      {error && <NoticeBox variant="danger">{error}</NoticeBox>}

      {submittedResult ? (
        <Card className="p-8 space-y-4 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-[var(--success)]" />
          <h2 className="text-xl font-bold text-[var(--primary-dark)]">
            KYC Assessment Submitted for Review
          </h2>
          <p className="text-sm text-[var(--muted)]">
            Auto-scored MCQ Result:{" "}
            <strong>
              {submittedResult.mcqScore} / {submittedResult.mcqTotal}
            </strong>
            . Your recorded recitation has been sent to our Super Admin Qari review queue.
          </p>
          <Badge variant="gold">Status: {submittedResult.status}</Badge>
        </Card>
      ) : !attemptId ? (
        <Card className="p-6 space-y-4">
          <h2 className="text-lg font-bold">Before You Start</h2>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-[var(--muted)]">
            <li>Ensure your microphone works clearly in a quiet room.</li>
            <li>You will record 1 short Quran recitation and answer 4 randomized Makharij &amp; Tajweed questions.</li>
            <li>The timer starts immediately and cannot be paused (8 minutes max).</li>
          </ul>
          <Button onClick={startExam} variant="primary" size="lg" disabled={loading}>
            {loading ? "Preparing Exam..." : "Start Timed KYC Test"}
          </Button>
        </Card>
      ) : (
        <form onSubmit={submitExam} className="space-y-5">
          <div className="flex items-center justify-between text-xs text-[var(--muted)]">
            <span>Attempt #{attemptNumber} of 3</span>
            <span>Answer keys are graded strictly server-side</span>
          </div>

          {questions.map((q, idx) => (
            <Card key={q.id} className="p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <Badge variant={q.question_type === "AUDIO_RECITATION" ? "gold" : "green"}>
                  Q{idx + 1}: {q.topic}
                </Badge>
              </div>
              <p className="text-sm font-semibold text-[var(--text)]">{q.prompt_en}</p>

              {q.arabic_text && (
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 text-center">
                  <p className="font-quran text-2xl text-[var(--primary-dark)]" lang="ar" dir="rtl">
                    {q.arabic_text}
                  </p>
                </div>
              )}

              {q.audio_sample_url && (
                <div className="flex items-center gap-2 text-xs">
                  <Volume2 className="h-4 w-4 text-[var(--primary)]" />
                  <audio controls src={q.audio_sample_url} className="h-8" />
                </div>
              )}

              {q.question_type === "AUDIO_RECITATION" ? (
                <div className="space-y-3 rounded-xl bg-[var(--surface-alt)] p-4">
                  <div className="flex flex-wrap items-center gap-3">
                    {!recording ? (
                      <Button type="button" variant="primary" size="sm" onClick={startRecording}>
                        <Mic className="h-4 w-4" />
                        {audioUrl ? "Re-record Recitation" : "Record Audio Recitation"}
                      </Button>
                    ) : (
                      <Button type="button" variant="danger" size="sm" onClick={stopRecording}>
                        <Square className="h-4 w-4" />
                        Stop Recording
                      </Button>
                    )}
                    {recording && (
                      <span className="text-xs font-semibold text-[var(--danger)] animate-pulse">
                        Recording in progress...
                      </span>
                    )}
                  </div>
                  {audioUrl && <audio controls src={audioUrl} className="w-full" />}
                </div>
              ) : (
                <div className="space-y-2">
                  {(q.options || []).map((opt) => (
                    <label
                      key={opt.id}
                      className={`flex items-center gap-3 rounded-xl border p-3 text-sm cursor-pointer transition ${
                        answers[q.id] === opt.id
                          ? "border-[var(--primary)] bg-[var(--primary-soft)]/50 font-semibold"
                          : "border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-alt)]"
                      }`}
                    >
                      <input
                        type="radio"
                        name={`q-${q.id}`}
                        value={opt.id}
                        checked={answers[q.id] === opt.id}
                        onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: opt.id }))}
                        required
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              )}
            </Card>
          ))}

          <Button type="submit" variant="gold" size="lg" className="w-full" disabled={loading}>
            {loading ? "Submitting..." : "Submit KYC Assessment"}
          </Button>
        </form>
      )}
    </div>
  );
}
