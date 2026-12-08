"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Video, Star, Users, Calendar, DollarSign, ShieldAlert } from "lucide-react";
import { Card, StatTile, NoticeBox } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDateTimeInTz } from "@/lib/utils";

export interface TeacherBookingItem {
  id: string;
  student_id: string;
  child_id: string | null;
  learner_name: string;
  subject: string;
  start_time: string;
  end_time: string;
  status: string;
  is_trial: boolean;
}

export function TeacherDashboardClient({
  fullName,
  teacherStatus,
  rejectionReason,
  timezone,
  ratingAvg,
  ratingCount,
  monthlyEarningsUsdCents,
  bookings,
  recentReviews,
}: {
  fullName: string;
  teacherStatus: string;
  rejectionReason: string | null;
  timezone: string;
  ratingAvg: number;
  ratingCount: number;
  monthlyEarningsUsdCents: number;
  bookings: TeacherBookingItem[];
  recentReviews: { id: string; rating: number; comment: string | null; created_at: string }[];
}) {
  const router = useRouter();
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 15_000);
    return () => clearInterval(id);
  }, []);

  const upcoming = bookings.filter(
    (b) => b.status !== "CANCELLED" && new Date(b.end_time).getTime() >= nowMs - 30 * 60_000
  );

  async function markAttendance(bookingId: string, attendanceStatus: "PRESENT" | "STUDENT_ABSENT") {
    const res = await fetch("/api/teacher/attendance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingId, attendanceStatus }),
    });
    if (res.ok) {
      setMsg(`Attendance marked: ${attendanceStatus}`);
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Badge variant={teacherStatus === "ACTIVE" ? "green" : "gold"}>
            Status: {teacherStatus}
          </Badge>
          <h1 className="mt-2 text-2xl font-extrabold text-[var(--primary-dark)]">
            Assalamu Alaikum, {fullName}
          </h1>
          <p className="text-sm text-[var(--muted)]">Timezone: {timezone}</p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/app/teacher/availability">Edit Availability</Link>
          </Button>
          <Button asChild variant="primary" size="sm">
            <Link href="/app/teacher/students">Students &amp; Checkpoints</Link>
          </Button>
        </div>
      </div>

      {teacherStatus !== "ACTIVE" && (
        <NoticeBox variant="warning" title="KYC Approval Required Before Receiving Bookings">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span>
              Your status is <strong>{teacherStatus}</strong>.
              {rejectionReason ? ` Note: ${rejectionReason}` : " Complete onboarding & your 8-minute KYC test to go live."}
            </span>
            <div className="flex gap-2 shrink-0">
              <Button asChild size="sm" variant="outline">
                <Link href="/app/teacher/onboarding">Profile &amp; Docs</Link>
              </Button>
              <Button asChild size="sm" variant="primary">
                <Link href="/app/teacher/kyc">
                  <ShieldAlert className="h-4 w-4" />
                  Take KYC Test
                </Link>
              </Button>
            </div>
          </div>
        </NoticeBox>
      )}

      {msg && <NoticeBox variant="success">{msg}</NoticeBox>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile
          label="Upcoming Classes"
          value={upcoming.length}
          icon={<Calendar className="h-5 w-5" />}
          tone="green"
        />
        <StatTile
          label="Unique Learners"
          value={new Set(bookings.map((b) => b.child_id || b.student_id)).size}
          icon={<Users className="h-5 w-5" />}
        />
        <StatTile
          label="Est. Monthly Earnings"
          value={`$${(monthlyEarningsUsdCents / 100).toFixed(2)}`}
          icon={<DollarSign className="h-5 w-5" />}
          tone="gold"
        />
        <StatTile
          label="Average Rating"
          value={`${ratingAvg.toFixed(1)} ★`}
          hint={`${ratingCount} verified reviews`}
          icon={<Star className="h-5 w-5" />}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-8 space-y-4">
          <h2 className="text-lg font-bold text-[var(--primary-dark)]">
            Today&apos;s &amp; Upcoming Classes
          </h2>
          {upcoming.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">
              No upcoming bookings scheduled yet.
            </p>
          ) : (
            <div className="space-y-3">
              {upcoming.map((b) => {
                const startMs = new Date(b.start_time).getTime();
                const canJoin = startMs - nowMs <= 5 * 60 * 1000;
                return (
                  <div
                    key={b.id}
                    className="rounded-xl border border-[var(--border)] p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge variant={b.is_trial ? "gold" : "green"}>
                          {b.is_trial ? "Trial" : b.subject}
                        </Badge>
                        <span className="text-xs font-semibold text-[var(--muted)]">
                          {formatDateTimeInTz(b.start_time, timezone)}
                        </span>
                      </div>
                      <p className="mt-1 font-bold text-[var(--text)]">
                        Learner: {b.learner_name}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {canJoin ? (
                        <Button asChild size="sm" variant="primary">
                          <Link href={`/app/room/${b.id}`}>
                            <Video className="h-4 w-4" />
                            Join Classroom
                          </Link>
                        </Button>
                      ) : (
                        <Button size="sm" variant="outline" disabled>
                          Join 5m before start
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => markAttendance(b.id, "PRESENT")}
                      >
                        Present
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => markAttendance(b.id, "STUDENT_ABSENT")}
                      >
                        Absent
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="p-6 lg:col-span-4 space-y-3">
          <h2 className="text-lg font-bold text-[var(--primary-dark)]">Recent Ratings</h2>
          {recentReviews.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">No student ratings received yet.</p>
          ) : (
            recentReviews.map((r) => (
              <div key={r.id} className="rounded-xl bg-[var(--surface-alt)] p-3 text-xs space-y-1">
                <p className="font-bold text-[var(--gold-dark)]">{"★".repeat(r.rating)}</p>
                {r.comment && <p className="text-[var(--text)]">{r.comment}</p>}
              </div>
            ))
          )}
        </Card>
      </div>
    </div>
  );
}
