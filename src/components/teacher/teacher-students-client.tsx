"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BookmarkCheck, ClipboardList } from "lucide-react";
import { Card, NoticeBox } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export interface TeacherStudentEntry {
  key: string;
  studentId: string;
  childId: string | null;
  learnerName: string;
  levelOrAge: string;
  latestSurah: number;
  latestAyah: number;
  latestPage: number;
  latestTopic: string;
  latestNotes: string;
}

export function TeacherStudentsClient({
  students,
}: {
  students: TeacherStudentEntry[];
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<TeacherStudentEntry | null>(students[0] || null);
  const [surah, setSurah] = useState(selected?.latestSurah || 1);
  const [ayah, setAyah] = useState(selected?.latestAyah || 1);
  const [page, setPage] = useState(selected?.latestPage || 1);
  const [topic, setTopic] = useState(selected?.latestTopic || "Makharij & Ghunnah");
  const [notes, setNotes] = useState(selected?.latestNotes || "");

  const [hwTitle, setHwTitle] = useState("");
  const [hwInstructions, setHwInstructions] = useState("");
  const [msg, setMsg] = useState("");

  function selectStudent(s: TeacherStudentEntry) {
    setSelected(s);
    setSurah(s.latestSurah);
    setAyah(s.latestAyah);
    setPage(s.latestPage);
    setTopic(s.latestTopic);
    setNotes(s.latestNotes);
  }

  async function saveCheckpoint(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    const res = await fetch("/api/teacher/checkpoint", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        studentId: selected.studentId,
        childId: selected.childId,
        surahNumber: surah,
        ayahNumber: ayah,
        pageNumber: page,
        tajweedTopic: topic,
        lessonNotes: notes,
      }),
    });
    if (res.ok) {
      setMsg(`Saved checkpoint for ${selected.learnerName}: Surah ${surah}:${ayah}`);
      router.refresh();
    }
  }

  async function assignHomework(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    const res = await fetch("/api/teacher/homework", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        studentId: selected.studentId,
        childId: selected.childId,
        title: hwTitle,
        instructions: hwInstructions,
        surahNumber: surah,
        ayahRange: `${ayah}-${ayah + 5}`,
      }),
    });
    if (res.ok) {
      setHwTitle("");
      setHwInstructions("");
      setMsg(`Assigned homework to ${selected.learnerName}.`);
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[var(--primary-dark)]">
          Students, Lesson Plans &amp; Checkpoints
        </h1>
        <p className="text-sm text-[var(--muted)]">
          Safeguarding mode active: contact details are hidden. Set the checkpoint for each learner&apos;s next class.
        </p>
      </div>

      {msg && <NoticeBox variant="success">{msg}</NoticeBox>}

      {students.length === 0 ? (
        <Card className="p-8 text-center text-sm text-[var(--muted)]">
          No students assigned yet. Students appear here automatically once they book a class with you.
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4 space-y-2.5">
            {students.map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => selectStudent(s)}
                className={`w-full rounded-[16px] border p-4 text-left transition ${
                  selected?.key === s.key
                    ? "border-2 border-[var(--primary)] bg-[var(--primary-soft)]/40"
                    : "border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-alt)]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <p className="font-bold text-[var(--text)]">{s.learnerName}</p>
                  <Badge variant="green">
                    S{s.latestSurah}:{s.latestAyah}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-[var(--muted)]">{s.levelOrAge}</p>
              </button>
            ))}
          </div>

          {selected && (
            <div className="lg:col-span-8 space-y-6">
              <Card className="p-6 space-y-4">
                <h2 className="text-lg font-bold text-[var(--primary-dark)] flex items-center gap-2">
                  <BookmarkCheck className="h-5 w-5 text-[var(--primary)]" />
                  Next Class Checkpoint — {selected.learnerName}
                </h2>
                <form onSubmit={saveCheckpoint} className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Surah (1–114)</label>
                      <Input
                        type="number"
                        min={1}
                        max={114}
                        value={surah}
                        onChange={(e) => setSurah(Number(e.target.value))}
                        required
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Ayah</label>
                      <Input
                        type="number"
                        min={1}
                        value={ayah}
                        onChange={(e) => setAyah(Number(e.target.value))}
                        required
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Mushaf Page</label>
                      <Input
                        type="number"
                        min={1}
                        max={604}
                        value={page}
                        onChange={(e) => setPage(Number(e.target.value))}
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Tajweed Focus Topic</label>
                    <Input value={topic} onChange={(e) => setTopic(e.target.value)} />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Lesson Plan &amp; Notes</label>
                    <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
                  </div>
                  <Button type="submit" variant="primary">
                    Save Next Class Checkpoint
                  </Button>
                </form>
              </Card>

              <Card className="p-6 space-y-4">
                <h2 className="text-lg font-bold text-[var(--primary-dark)] flex items-center gap-2">
                  <ClipboardList className="h-5 w-5 text-[var(--gold-dark)]" />
                  Assign Homework
                </h2>
                <form onSubmit={assignHomework} className="space-y-3">
                  <Input
                    value={hwTitle}
                    onChange={(e) => setHwTitle(e.target.value)}
                    placeholder="e.g. Practice Surah Al-Mulk Ayahs 1–5 with Ghunnah"
                    required
                  />
                  <Textarea
                    value={hwInstructions}
                    onChange={(e) => setHwInstructions(e.target.value)}
                    placeholder="Practice 5 times daily focusing on Noon Mushaddadah..."
                    required
                  />
                  <Button type="submit" variant="gold">
                    Send Homework to Student
                  </Button>
                </form>
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
