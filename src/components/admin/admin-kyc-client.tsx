"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, XCircle, RotateCcw, FileText } from "lucide-react";
import { Card, NoticeBox } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface KycQueueItem {
  attemptId: string;
  teacherId: string;
  teacherName: string;
  teacherEmail: string;
  teacherStatus: string;
  attemptNumber: number;
  mcqScore: number | null;
  mcqTotal: number | null;
  submittedAt: string | null;
  audioSignedUrl: string | null;
  documents: { id: string; docType: string; title: string; signedUrl: string | null }[];
}

export function AdminKycClient({ items }: { items: KycQueueItem[] }) {
  const router = useRouter();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");

  async function decide(
    item: KycQueueItem,
    decision: "APPROVE" | "REJECT" | "RETEST"
  ) {
    const res = await fetch("/api/admin/kyc", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        attemptId: item.attemptId,
        teacherId: item.teacherId,
        decision,
        notes: notes[item.attemptId] || "",
      }),
    });
    if (res.ok) {
      setMsg(`Updated ${item.teacherName} (${decision}). Teacher alerted.`);
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-[var(--primary-dark)]">
        Teacher KYC Review Queue
      </h1>

      {msg && <NoticeBox variant="success">{msg}</NoticeBox>}

      {items.length === 0 ? (
        <Card className="p-8 text-center text-sm text-[var(--muted)]">
          No submitted KYC attempts awaiting review.
        </Card>
      ) : (
        <div className="space-y-5">
          {items.map((item) => (
            <Card key={item.attemptId} className="p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold">{item.teacherName}</h2>
                  <p className="text-xs text-[var(--muted)]">
                    {item.teacherEmail} • Attempt #{item.attemptNumber}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="green">
                    MCQ Score: {item.mcqScore ?? 0}/{item.mcqTotal ?? 4}
                  </Badge>
                  <Badge variant="gold">{item.teacherStatus}</Badge>
                </div>
              </div>

              {item.audioSignedUrl ? (
                <div className="rounded-xl bg-[var(--surface-alt)] p-3 space-y-1.5">
                  <p className="text-xs font-bold">Recorded Recitation Submission</p>
                  <audio controls src={item.audioSignedUrl} className="w-full" />
                </div>
              ) : (
                <p className="text-xs text-[var(--muted)]">
                  No audio recording file attached (or bucket not configured).
                </p>
              )}

              {item.documents.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase text-[var(--muted)]">
                    Uploaded Private Documents
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {item.documents.map((doc) => (
                      <a
                        key={doc.id}
                        href={doc.signedUrl || "#"}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--surface-alt)]"
                      >
                        <FileText className="h-3.5 w-3.5 text-[var(--primary)]" />
                        {doc.docType}: {doc.title}
                      </a>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center pt-2 border-t border-[var(--border)]">
                <Input
                  placeholder="Optional rejection reason or retest feedback..."
                  value={notes[item.attemptId] || ""}
                  onChange={(e) =>
                    setNotes((prev) => ({ ...prev, [item.attemptId]: e.target.value }))
                  }
                  className="flex-1 h-9 text-xs"
                />
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="primary" onClick={() => decide(item, "APPROVE")}>
                    <CheckCircle2 className="h-4 w-4" />
                    Approve
                  </Button>
                  <Button size="sm" variant="gold" onClick={() => decide(item, "RETEST")}>
                    <RotateCcw className="h-4 w-4" />
                    Request Retest
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => decide(item, "REJECT")}>
                    <XCircle className="h-4 w-4" />
                    Reject
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
