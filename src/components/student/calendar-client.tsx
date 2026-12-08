"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Video, XCircle, Star } from "lucide-react";
import { Card, NoticeBox } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDateTimeInTz } from "@/lib/utils";

export interface CalendarBookingItem {
  id: string;
  subject: string;
  start_time: string;
  end_time: string;
  status: string;
  is_trial: boolean;
  teacher_name: string;
  has_review: boolean;
}

export function StudentCalendarClient({
  timezone,
  bookings,
}: {
  timezone: string;
  bookings: CalendarBookingItem[];
}) {
  const router = useRouter();
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [reviewBookingId, setReviewBookingId] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 15_000);
    return () => clearInterval(id);
  }, []);

  async function cancelBooking(bookingId: string) {
    const res = await fetch("/api/bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingId, action: "CANCEL" }),
    });
    if (res.ok) {
      setMsg("Class cancelled.");
      router.refresh();
    }
  }

  async function submitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!reviewBookingId) return;
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingId: reviewBookingId, rating, comment }),
    });
    if (res.ok) {
      setReviewBookingId(null);
      setComment("");
      setMsg("Thank you! Your teacher rating was saved.");
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[var(--primary-dark)]">
          Class Calendar &amp; History
        </h1>
        <p className="text-sm text-[var(--muted)]">
          All times shown in <strong>{timezone}</strong>. Join opens 5 minutes before start.
        </p>
      </div>

      {msg && <NoticeBox variant="success">{msg}</NoticeBox>}

      {bookings.length === 0 ? (
        <Card className="p-8 text-center text-sm text-[var(--muted)]">
          No classes scheduled yet.{" "}
          <Link href="/app/student/teachers" className="font-semibold text-[var(--primary)] underline">
            Find a verified teacher
          </Link>
          .
        </Card>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => {
            const startMs = new Date(b.start_time).getTime();
            const endMs = new Date(b.end_time).getTime();
            const canJoin =
              b.status !== "CANCELLED" &&
              b.status !== "COMPLETED" &&
              startMs - nowMs <= 5 * 60 * 1000 &&
              endMs + 15 * 60 * 1000 >= nowMs;
            const isPast = endMs < nowMs || b.status === "COMPLETED";

            return (
              <Card key={b.id} className="p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={b.is_trial ? "gold" : "green"}>
                      {b.is_trial ? "Trial" : b.subject}
                    </Badge>
                    <Badge variant={b.status === "CANCELLED" ? "red" : "gray"}>{b.status}</Badge>
                    <span className="text-xs font-semibold text-[var(--muted)]">
                      {formatDateTimeInTz(b.start_time, timezone)}
                    </span>
                  </div>
                  <p className="text-base font-bold text-[var(--text)]">Teacher: {b.teacher_name}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {canJoin && (
                    <Button asChild size="sm" variant="primary">
                      <Link href={`/app/room/${b.id}`}>
                        <Video className="h-4 w-4" />
                        Join Room
                      </Link>
                    </Button>
                  )}
                  {!isPast && b.status !== "CANCELLED" && (
                    <Button size="sm" variant="outline" onClick={() => cancelBooking(b.id)}>
                      <XCircle className="h-4 w-4" />
                      Cancel
                    </Button>
                  )}
                  {isPast && b.status !== "CANCELLED" && !b.has_review && (
                    <Button size="sm" variant="gold" onClick={() => setReviewBookingId(b.id)}>
                      <Star className="h-4 w-4" />
                      Rate Class
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {reviewBookingId && (
        <Card className="p-6 space-y-4 border-2 border-[var(--primary)]">
          <h2 className="text-lg font-bold">Leave Teacher Feedback</h2>
          <form onSubmit={submitReview} className="space-y-3">
            <div className="flex items-center gap-3 text-sm">
              <label className="font-semibold">Rating (1–5):</label>
              <Input
                type="number"
                min={1}
                max={5}
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="w-24"
              />
            </div>
            <Input
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="How was your session?"
            />
            <div className="flex gap-2">
              <Button type="submit" variant="primary" size="sm">
                Submit Rating
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setReviewBookingId(null)}
              >
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
