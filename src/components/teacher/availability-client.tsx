"use client";

import { useState } from "react";
import { Card, NoticeBox } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

interface DaySlot {
  dayOfWeek: number;
  enabled: boolean;
  startHour: string;
  endHour: string;
}

export function AvailabilityClient({
  initialSlots,
}: {
  initialSlots: { day_of_week: number; start_minute: number; end_minute: number; is_active: boolean }[];
}) {
  const [days, setDays] = useState<DaySlot[]>(() =>
    DAYS.map((_, idx) => {
      const match = initialSlots.find((s) => s.day_of_week === idx && s.is_active);
      const toTime = (m: number) =>
        `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
      return {
        dayOfWeek: idx,
        enabled: Boolean(match),
        startHour: match ? toTime(match.start_minute) : "09:00",
        endHour: match ? toTime(match.end_minute) : "18:00",
      };
    })
  );
  const [saved, setSaved] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const toMinutes = (t: string) => {
      const [h, m] = t.split(":").map(Number);
      return (h || 0) * 60 + (m || 0);
    };
    const payload = days
      .filter((d) => d.enabled)
      .map((d) => ({
        dayOfWeek: d.dayOfWeek,
        startMinute: toMinutes(d.startHour),
        endMinute: toMinutes(d.endHour),
        isActive: true,
      }));

    const res = await fetch("/api/teacher/availability", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slots: payload }),
    });
    if (res.ok) setSaved(true);
  }

  return (
    <Card className="max-w-3xl p-6 space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-[var(--primary-dark)]">
          Weekly Availability Calendar
        </h1>
        <p className="text-sm text-[var(--muted)]">
          Set recurring teaching hours (UTC). Students see these converted into their local timezone.
        </p>
      </div>

      {saved && <NoticeBox variant="success">Weekly availability updated!</NoticeBox>}

      <form onSubmit={save} className="space-y-3">
        {days.map((d, idx) => (
          <div
            key={d.dayOfWeek}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] p-3"
          >
            <label className="flex items-center gap-2.5 text-sm font-bold w-32 cursor-pointer">
              <input
                type="checkbox"
                checked={d.enabled}
                onChange={(e) => {
                  const next = [...days];
                  next[idx].enabled = e.target.checked;
                  setDays(next);
                }}
              />
              {DAYS[d.dayOfWeek]}
            </label>
            <div className="flex items-center gap-2">
              <Input
                type="time"
                value={d.startHour}
                disabled={!d.enabled}
                onChange={(e) => {
                  const next = [...days];
                  next[idx].startHour = e.target.value;
                  setDays(next);
                }}
                className="w-32 h-9"
              />
              <span className="text-xs text-[var(--muted)]">to</span>
              <Input
                type="time"
                value={d.endHour}
                disabled={!d.enabled}
                onChange={(e) => {
                  const next = [...days];
                  next[idx].endHour = e.target.value;
                  setDays(next);
                }}
                className="w-32 h-9"
              />
            </div>
          </div>
        ))}
        <Button type="submit" variant="primary">
          Save Availability
        </Button>
      </form>
    </Card>
  );
}
