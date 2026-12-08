import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth/guards";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { dispatchNotification } from "@/lib/notifications/dispatch";

const checkpointSchema = z.object({
  bookingId: z.string().uuid().optional(),
  studentId: z.string().uuid(),
  childId: z.string().uuid().nullable().optional(),
  surahNumber: z.coerce.number().int().min(1).max(114),
  ayahNumber: z.coerce.number().int().min(1),
  pageNumber: z.coerce.number().int().min(1).max(604).default(1),
  tajweedTopic: z.string().trim().max(160).optional(),
  lessonNotes: z.string().trim().max(1500).optional(),
  ratingScore: z.coerce.number().int().min(1).max(5).optional(),
  completeBooking: z.boolean().optional(),
});

export async function POST(req: Request) {
  const auth = await requireApiUser(["TEACHER"]);
  if ("error" in auth) return auth.error;

  const parsed = checkpointSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid checkpoint data" }, { status: 400 });
  }

  const d = parsed.data;
  const admin = getSupabaseAdmin();
  const { data: teacher } = await admin
    .from("teachers")
    .select("id")
    .eq("user_id", auth.user.id)
    .single();

  if (!teacher) return NextResponse.json({ error: "Teacher missing" }, { status: 404 });

  const { data: cp, error } = await admin
    .from("student_progress")
    .insert({
      student_id: d.studentId,
      child_id: d.childId || null,
      teacher_id: teacher.id,
      booking_id: d.bookingId || null,
      surah_number: d.surahNumber,
      ayah_number: d.ayahNumber,
      page_number: d.pageNumber,
      tajweed_topic: d.tajweedTopic || null,
      lesson_notes: d.lessonNotes || null,
      rating_score: d.ratingScore || null,
      is_checkpoint: true,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: "Could not save checkpoint" }, { status: 500 });

  if (d.completeBooking && d.bookingId) {
    await admin
      .from("class_bookings")
      .update({ status: "COMPLETED" })
      .eq("id", d.bookingId)
      .eq("teacher_id", teacher.id);

    await admin
      .from("class_sessions")
      .update({
        ended_at: new Date().toISOString(),
        attendance_status: "PRESENT",
        teacher_notes: d.lessonNotes || null,
      })
      .eq("booking_id", d.bookingId);
  }

  const { data: stu } = await admin
    .from("students")
    .select("user_id")
    .eq("id", d.studentId)
    .single();

  if (stu) {
    await dispatchNotification({
      userId: stu.user_id,
      type: "CHECKPOINT_SAVED",
      title: `Next Lesson Checkpoint: Surah ${d.surahNumber}:${d.ayahNumber}`,
      body: d.tajweedTopic
        ? `Focus topic: ${d.tajweedTopic}. ${d.lessonNotes || ""}`
        : d.lessonNotes || "Your teacher updated your lesson checkpoint.",
      actionUrl: "/app/student/progress",
    });
  }

  return NextResponse.json({ ok: true, checkpoint: cp });
}
