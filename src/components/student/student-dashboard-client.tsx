"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Calendar, BookOpen, Clock, Award, Video, Sparkles } from "lucide-react";
import { Card, StatTile, ProgressBar, NoticeBox } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { formatDateTimeInTz } from "@/lib/utils";

export interface StudentChildRow {
  id: string;
  display_name: string;
  age: number;
  level: string;
  goal: string;
}

export interface StudentBookingRow {
  id: string;
  child_id: string | null;
  subject: string;
  start_time: string;
  end_time: string;
  duration_minutes: number;
  status: string;
  is_trial: boolean;
  teacher_name: string;
}

export interface StudentCheckpointRow {
  id: string;
  child_id: string | null;
  surah_number: number;
  ayah_number: number;
  page_number: number;
  tajweed_topic: string | null;
  lesson_notes: string | null;
  created_at: string;
}

export function StudentDashboardClient({
  fullName,
  timezone,
  accountType,
  trialUsed,
  classesRemaining,
  activePlanName,
  childrenProfiles,
  bookings,
  checkpoints,
  pendingHomeworkCount,
}: {
  fullName: string;
  timezone: string;
  accountType: string;
  trialUsed: boolean;
  classesRemaining: number;
  activePlanName: string | null;
  childrenProfiles: StudentChildRow[];
  bookings: StudentBookingRow[];
  checkpoints: StudentCheckpointRow[];
  pendingHomeworkCount: number;
}) {
  const [selectedChildId, setSelectedChildId] = useState<string>(
    childrenProfiles[0]?.id || "ALL"
  );
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 15_000);
    return () => clearInterval(id);
  }, []);

  const filteredBookings =
    selectedChildId === "ALL" || childrenProfiles.length === 0
      ? bookings
      : bookings.filter((b) => !b.child_id || b.child_id === selectedChildId);

  const upcoming = filteredBookings
    .filter((b) => b.status !== "CANCELLED" && new Date(b.end_time).getTime() > nowMs)
    .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());

  const nextClass = upcoming[0] || null;
  const joinEnabled = nextClass
    ? new Date(nextClass.start_time).getTime() - nowMs <= 5 * 60 * 1000
    : false;

  const completedCount = filteredBookings.filter((b) => b.status === "COMPLETED").length;

  const latestCheckpoint =
    (selectedChildId !== "ALL"
      ? checkpoints.find((c) => c.child_id === selectedChildId)
      : checkpoints[0]) || checkpoints[0] || null;

  const selectedChild = childrenProfiles.find((c) => c.id === selectedChildId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Badge variant="green">
            {accountType === "PARENT" ? "Parent Multi-Child Portal" : "Student Dashboard"}
          </Badge>
          <h1 className="mt-2 text-2xl font-extrabold text-[var(--primary-dark)] sm:text-3xl">
            Assalamu Alaikum, {fullName}
          </h1>
          <p className="text-sm text-[var(--muted)]">
            Showing schedule in your timezone: <strong>{timezone}</strong>
          </p>
        </div>

        {childrenProfiles.length > 0 && (
          <div className="flex items-center gap-2">
            <label htmlFor="child-switcher" className="text-xs font-semibold text-[var(--text)]">
              Viewing Child:
            </label>
            <Select
              id="child-switcher"
              value={selectedChildId}
              onChange={(e) => setSelectedChildId(e.target.value)}
              className="w-48 h-10"
            >
              <option value="ALL">All Children</option>
              {childrenProfiles.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.display_name} (Age {c.age})
                </option>
              ))}
            </Select>
          </div>
        )}
      </div>

      {selectedChild && (
        <NoticeBox variant="gold" title={`Active Learner: ${selectedChild.display_name}`}>
          Level: <strong>{selectedChild.level}</strong> • Goal: {selectedChild.goal}
        </NoticeBox>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile
          label="Classes Remaining"
          value={classesRemaining}
          hint={activePlanName ? `${activePlanName} Plan` : trialUsed ? "Trial used" : "1 Free Trial ready"}
          icon={<Sparkles className="h-5 w-5" />}
          tone="green"
        />
        <StatTile
          label="Current Checkpoint"
          value={
            latestCheckpoint
              ? `Surah ${latestCheckpoint.surah_number}:${latestCheckpoint.ayah_number}`
              : "Surah 1:1"
          }
          hint={latestCheckpoint?.tajweed_topic || "Ready for first lesson"}
          icon={<BookOpen className="h-5 w-5" />}
          tone="gold"
        />
        <StatTile
          label="Completed Classes"
          value={completedCount}
          hint="All-time 1-on-1 sessions"
          icon={<Award className="h-5 w-5" />}
        />
        <StatTile
          label="Pending Homework"
          value={pendingHomeworkCount}
          hint="Review in Progress & Homework"
          icon={<Clock className="h-5 w-5" />}
          tone="orange"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[var(--primary-dark)]">Next Scheduled Class</h2>
            <Link href="/app/student/calendar" className="text-xs font-semibold text-[var(--primary)] hover:underline">
              Full Calendar →
            </Link>
          </div>

          {nextClass ? (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge variant={nextClass.is_trial ? "gold" : "green"}>
                  {nextClass.is_trial ? "Free 25-Min Trial" : nextClass.subject}
                </Badge>
                <span className="text-xs font-semibold text-[var(--muted)]">
                  {formatDateTimeInTz(nextClass.start_time, timezone)}
                </span>
              </div>
              <p className="text-base font-bold text-[var(--text)]">
                With {nextClass.teacher_name}
              </p>
              <p className="text-xs text-[var(--muted)]">
                The Join Classroom button automatically activates 5 minutes before your scheduled start time.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                {joinEnabled ? (
                  <Button asChild variant="primary">
                    <Link href={`/app/room/${nextClass.id}`}>
                      <Video className="h-4 w-4" />
                      Join Live Classroom
                    </Link>
                  </Button>
                ) : (
                  <Button variant="outline" disabled>
                    <Video className="h-4 w-4" />
                    Join Enables 5 Min Before Start
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[var(--border)] p-6 text-center space-y-3">
              <Calendar className="mx-auto h-8 w-8 text-[var(--primary)]" />
              <p className="text-sm font-medium text-[var(--text)]">
                No upcoming classes booked yet.
              </p>
              <Button asChild variant="primary" size="sm">
                <Link href="/app/student/teachers">
                  {trialUsed ? "Book Next Class" : "Book Your Free Trial"}
                </Link>
              </Button>
            </div>
          )}
        </Card>

        <Card className="p-6 lg:col-span-5 space-y-4">
          <h2 className="text-lg font-bold text-[var(--primary-dark)]">Mushaf &amp; Tajweed Progress</h2>
          <ProgressBar
            value={latestCheckpoint ? latestCheckpoint.page_number : 1}
            max={604}
            label="Mushaf Page Position"
          />
          {latestCheckpoint?.lesson_notes && (
            <div className="rounded-xl bg-[var(--surface-alt)] p-3.5 text-xs text-[var(--text)]">
              <p className="font-bold text-[var(--primary-dark)]">Latest Teacher Note</p>
              <p className="mt-1 text-[var(--muted)]">{latestCheckpoint.lesson_notes}</p>
            </div>
          )}
          <div className="flex flex-wrap gap-2 pt-2">
            <Button asChild variant="secondary" size="sm">
              <Link href="/app/learn">Practice Offline Tajweed</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/app/student/plans">Manage Plan</Link>
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
