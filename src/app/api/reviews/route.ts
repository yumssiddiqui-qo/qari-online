import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth/guards";
import { getSupabaseAdmin } from "@/lib/supabase/server";

const reviewSchema = z.object({
  bookingId: z.string().uuid(),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(800).optional(),
});

export async function POST(req: Request) {
  const auth = await requireApiUser(["STUDENT"]);
  if ("error" in auth) return auth.error;

  const parsed = reviewSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid review" }, { status: 400 });

  const admin = getSupabaseAdmin();
  const { data: student } = await admin
    .from("students")
    .select("id")
    .eq("user_id", auth.user.id)
    .single();

  const { data: booking } = await admin
    .from("class_bookings")
    .select("id, student_id, teacher_id")
    .eq("id", parsed.data.bookingId)
    .single();

  if (!student || !booking || booking.student_id !== student.id) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }

  const { error } = await admin.from("reviews").upsert(
    {
      booking_id: booking.id,
      student_id: student.id,
      teacher_id: booking.teacher_id,
      rating: parsed.data.rating,
      comment: parsed.data.comment || null,
      is_published: true,
    },
    { onConflict: "booking_id" }
  );

  if (error) return NextResponse.json({ error: "Could not save review" }, { status: 500 });

  const { data: allReviews } = await admin
    .from("reviews")
    .select("rating")
    .eq("teacher_id", booking.teacher_id)
    .eq("is_published", true);

  if (allReviews && allReviews.length > 0) {
    const avg = allReviews.reduce((s, r) => s + r.rating, 0) / allReviews.length;
    await admin
      .from("teachers")
      .update({
        rating_avg: Number(avg.toFixed(2)),
        rating_count: allReviews.length,
      })
      .eq("id", booking.teacher_id);
  }

  return NextResponse.json({ ok: true });
}
