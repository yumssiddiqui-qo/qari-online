import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth/guards";
import { getSupabaseAdmin } from "@/lib/supabase/server";

const attSchema = z.object({
  bookingId: z.string().uuid(),
  attendanceStatus: z.enum(["PRESENT", "STUDENT_ABSENT", "TEACHER_ABSENT"]),
  teacherNotes: z.string().max(1000).optional(),
});

export async function POST(req: Request) {
  const auth = await requireApiUser(["TEACHER"]);
  if ("error" in auth) return auth.error;

  const parsed = attSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid attendance" }, { status: 400 });

  const admin = getSupabaseAdmin();
  const { data: teacher } = await admin
    .from("teachers")
    .select("id")
    .eq("user_id", auth.user.id)
    .single();

  if (!teacher) return NextResponse.json({ error: "Teacher missing" }, { status: 404 });

  const { data: booking } = await admin
    .from("class_bookings")
    .select("id")
    .eq("id", parsed.data.bookingId)
    .eq("teacher_id", teacher.id)
    .single();

  if (!booking) return NextResponse.json({ error: "Booking not found" }, { status: 404 });

  await admin
    .from("class_sessions")
    .update({
      attendance_status: parsed.data.attendanceStatus,
      teacher_notes: parsed.data.teacherNotes || null,
      ended_at: new Date().toISOString(),
    })
    .eq("booking_id", booking.id);

  await admin
    .from("class_bookings")
    .update({
      status: parsed.data.attendanceStatus === "STUDENT_ABSENT" ? "NO_SHOW" : "COMPLETED",
    })
    .eq("id", booking.id);

  return NextResponse.json({ ok: true });
}
