"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarCheck } from "lucide-react";
import { Card, NoticeBox } from "@/components/ui/card";
import { Select, Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function BookClassWidget({
  teacherId,
  teacherName,
  timezone,
  trialAvailable,
  classesRemaining,
  childrenProfiles,
}: {
  teacherId: string;
  teacherName: string;
  timezone: string;
  trialAvailable: boolean;
  classesRemaining: number;
  childrenProfiles: { id: string; display_name: string }[];
}) {
  const router = useRouter();

  // Default to tomorrow at next top-of-hour so it's always >= future
  const defaultDate = useMemo(() => {
    const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
    return d.toISOString().slice(0, 10);
  }, []);

  const [dateStr, setDateStr] = useState(defaultDate);
  const [timeStr, setTimeStr] = useState("16:00");
  const [subject, setSubject] = useState("Tajweed");
  const [isTrial, setIsTrial] = useState(trialAvailable);
  const [childId, setChildId] = useState(childrenProfiles[0]?.id || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleBook(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const localIso = new Date(`${dateStr}T${timeStr}:00`).toISOString();
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          teacherId,
          childId: childId || null,
          startTimeUtc: localIso,
          durationMinutes: isTrial ? 25 : 30,
          subject,
          isTrial,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Could not book class.");
        setLoading(false);
        return;
      }
      router.push("/app/student/calendar");
      router.refresh();
    } catch {
      setError("Network error while booking.");
      setLoading(false);
    }
  }

  return (
    <Card className="p-6 space-y-4">
      <h2 className="text-lg font-bold text-[var(--primary-dark)]">
        Book 1-on-1 Session with {teacherName}
      </h2>
      <p className="text-xs text-[var(--muted)]">
        Times entered in your local browser timezone ({timezone}) and stored in UTC.
      </p>

      {error && <NoticeBox variant="danger">{error}</NoticeBox>}

      <form onSubmit={handleBook} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold">Date</label>
            <Input type="date" value={dateStr} onChange={(e) => setDateStr(e.target.value)} required />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Start Time</label>
            <Input type="time" value={timeStr} onChange={(e) => setTimeStr(e.target.value)} required />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold">Subject</label>
            <Select value={subject} onChange={(e) => setSubject(e.target.value)}>
              <option value="Nazra">Nazra (Reading)</option>
              <option value="Tajweed">Tajweed</option>
              <option value="Hifz">Hifz (Memorization)</option>
              <option value="Tafseer">Tafseer</option>
              <option value="Arabic">Arabic</option>
              <option value="Islamic Studies">Islamic Studies</option>
            </Select>
          </div>

          {childrenProfiles.length > 0 && (
            <div>
              <label className="mb-1 block text-xs font-semibold">Student / Child</label>
              <Select value={childId} onChange={(e) => setChildId(e.target.value)}>
                {childrenProfiles.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.display_name}
                  </option>
                ))}
              </Select>
            </div>
          )}
        </div>

        <div className="rounded-xl bg-[var(--surface-alt)] p-3 text-xs space-y-1.5">
          {trialAvailable && (
            <label className="flex items-center gap-2 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={isTrial}
                onChange={(e) => setIsTrial(e.target.checked)}
              />
              Use Free 25-Minute Trial Class
            </label>
          )}
          <p className="text-[var(--muted)]">
            {isTrial
              ? "Free trial creates a LiveKit room automatically at no cost."
              : `Uses 1 class credit (${classesRemaining} remaining in active plan).`}
          </p>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          className="w-full"
          disabled={loading || (!isTrial && classesRemaining <= 0)}
        >
          <CalendarCheck className="h-4 w-4" />
          {loading
            ? "Booking & Creating Room..."
            : isTrial
              ? "Confirm Free Trial Booking"
              : "Confirm Class Booking"}
        </Button>
      </form>
    </Card>
  );
}
