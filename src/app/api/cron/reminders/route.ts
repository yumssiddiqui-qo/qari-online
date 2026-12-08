import { NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";
import { dispatchNotification } from "@/lib/notifications/dispatch";

export async function GET(req: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: true, skipped: "DB not configured" });
  }

  const admin = getSupabaseAdmin();
  const now = Date.now();
  const in24h = new Date(now + 24 * 60 * 60 * 1000).toISOString();

  const { data: upcoming } = await admin
    .from("class_bookings")
    .select(
      "id, subject, start_time, reminder_24h_sent, reminder_1h_sent, reminder_10m_sent, students(user_id), teachers(user_id)"
    )
    .in("status", ["SCHEDULED", "CONFIRMED"])
    .gt("start_time", new Date(now).toISOString())
    .lte("start_time", in24h);

  let sentCount = 0;

  for (const b of upcoming || []) {
    const diffMin = (new Date(b.start_time).getTime() - now) / 60_000;
    const stuObj = Array.isArray(b.students) ? b.students[0] : b.students;
    const tchObj = Array.isArray(b.teachers) ? b.teachers[0] : b.teachers;
    const stuUserId = (stuObj as { user_id?: string } | null)?.user_id;
    const tchUserId = (tchObj as { user_id?: string } | null)?.user_id;

    let tier: "24h" | "1h" | "10m" | null = null;
    if (diffMin <= 15 && !b.reminder_10m_sent) tier = "10m";
    else if (diffMin <= 65 && !b.reminder_1h_sent) tier = "1h";
    else if (diffMin <= 24 * 60 && !b.reminder_24h_sent) tier = "24h";

    if (!tier) continue;

    const label = tier === "10m" ? "in 10 minutes" : tier === "1h" ? "in 1 hour" : "in 24 hours";
    const recipients = [
      stuUserId ? { id: stuUserId, url: "/app/student/calendar" } : null,
      tchUserId ? { id: tchUserId, url: "/app/teacher" } : null,
    ].filter(Boolean) as { id: string; url: string }[];

    await Promise.all(
      recipients.map((r) =>
        dispatchNotification({
          userId: r.id,
          type: `CLASS_REMINDER_${tier.toUpperCase()}`,
          title: `Class Reminder (${label})`,
          body: `Your ${b.subject} 1-on-1 Quran class begins ${label}.`,
          actionUrl: r.url,
          metadata: { bookingId: b.id },
        })
      )
    );

    const updateCol =
      tier === "10m"
        ? { reminder_10m_sent: true }
        : tier === "1h"
          ? { reminder_1h_sent: true }
          : { reminder_24h_sent: true };
    await admin.from("class_bookings").update(updateCol).eq("id", b.id);
    sentCount += 1;
  }

  return NextResponse.json({ ok: true, remindersDispatched: sentCount });
}
