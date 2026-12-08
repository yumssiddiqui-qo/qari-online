"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, BookOpen } from "lucide-react";
import { Card, NoticeBox } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface HomeworkItem {
  id: string;
  title: string;
  instructions: string;
  surah_number: number | null;
  ayah_range: string | null;
  due_date: string | null;
  completed_at: string | null;
  student_submission_notes: string | null;
}

export interface ProgressEntry {
  id: string;
  surah_number: number;
  ayah_number: number;
  page_number: number;
  tajweed_topic: string | null;
  lesson_notes: string | null;
  rating_score: number | null;
  created_at: string;
}

export function StudentProgressClient({
  checkpoints,
  homeworkList,
}: {
  checkpoints: ProgressEntry[];
  homeworkList: HomeworkItem[];
}) {
  const router = useRouter();
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");

  async function submitHomework(homeworkId: string) {
    const note = notesById[homeworkId] || "Practiced daily as instructed.";
    const res = await fetch("/api/student/homework", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ homeworkId, submissionNotes: note }),
    });
    if (res.ok) {
      setMsg("Homework marked as completed!");
      router.refresh();
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-[var(--primary-dark)]">
          Progress Checkpoints &amp; Homework
        </h1>
        <p className="text-sm text-[var(--muted)]">
          Track your saved Mushaf positions and weekly teacher assignments.
        </p>
      </div>

      {msg && <NoticeBox variant="success">{msg}</NoticeBox>}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6 space-y-4">
          <h2 className="text-lg font-bold text-[var(--primary-dark)]">Saved Lesson Checkpoints</h2>
          {checkpoints.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">No class checkpoints recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {checkpoints.map((cp) => (
                <div key={cp.id} className="rounded-xl border border-[var(--border)] p-4 text-sm space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[var(--primary-dark)] flex items-center gap-1.5">
                      <BookOpen className="h-4 w-4" />
                      Surah {cp.surah_number} : Ayah {cp.ayah_number} (Page {cp.page_number})
                    </span>
                    <span className="text-xs text-[var(--muted)]">
                      {new Date(cp.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  {cp.tajweed_topic && <Badge variant="green">{cp.tajweed_topic}</Badge>}
                  {cp.lesson_notes && <p className="text-xs text-[var(--muted)] pt-1">{cp.lesson_notes}</p>}
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-6 space-y-4">
          <h2 className="text-lg font-bold text-[var(--primary-dark)]">Assigned Homework</h2>
          {homeworkList.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">No homework assigned yet.</p>
          ) : (
            <div className="space-y-3">
              {homeworkList.map((hw) => (
                <div key={hw.id} className="rounded-xl border border-[var(--border)] p-4 space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <p className="font-bold">{hw.title}</p>
                    <Badge variant={hw.completed_at ? "green" : "orange"}>
                      {hw.completed_at ? "Completed" : "Pending"}
                    </Badge>
                  </div>
                  <p className="text-xs text-[var(--muted)]">{hw.instructions}</p>
                  {!hw.completed_at ? (
                    <div className="flex gap-2 pt-1">
                      <Input
                        placeholder="Add practice note..."
                        value={notesById[hw.id] || ""}
                        onChange={(e) =>
                          setNotesById((prev) => ({ ...prev, [hw.id]: e.target.value }))
                        }
                        className="h-9 text-xs"
                      />
                      <Button size="sm" variant="primary" onClick={() => submitHomework(hw.id)}>
                        <CheckCircle2 className="h-4 w-4" />
                        Done
                      </Button>
                    </div>
                  ) : (
                    <p className="text-xs text-[var(--primary)]">
                      Submitted: {hw.student_submission_notes}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
