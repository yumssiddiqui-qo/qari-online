import { NextResponse } from "next/server";
import { z } from "zod";
import crypto from "node:crypto";
import { requireApiUser } from "@/lib/auth/guards";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { dispatchNotification } from "@/lib/notifications/dispatch";

const bookingSchema = z.object({
  teacherId: z.string().uuid(),
  childId: z.string().uuid().nullable().optional(),
  startTimeUtc: z.string().datetime(),
  durationMinutes: z.coerce.number().int().refine((v) => [25, 30, 45, 60].includes(v)).default(30),
  subject: z.string().trim().min(2).max(80).default("Tajweed"),
  isTrial: z.boolean().default(false),
});

export async function POST(req: Request) {
  const auth = await requireApiUser(["STUDENT"]);
  if ("error" in auth) return auth.error;

  const body = await req.json();
  const parsed = bookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid booking details" }, { status: 400 });
  }

  const d = parsed.data;
  const start = new Date(d.startTimeUtc);
  if (start.getTime() < Date.now() - 60_000) {
    return NextResponse.json({ error: "Cannot book a class in the past." }, { status: 400 });
  }

  const admin = getSupabaseAdmin();

  // Ensure teacher is ACTIVE (KYC approved)
  const { data: teacher } = await admin
    .from("teachers")
    .select("id, user_id, status")
    .eq("id", d.teacherId)
    .single();

  if (!teacher || teacher.status !== "ACTIVE") {
    return NextResponse.json(
      { error: "Teacher is not verified/active for bookings yet." },
      { status: 403 }
    );
  }

  const { data: student } = await admin
    .from("students")
    .select("id, trial_used")
    .eq("user_id", auth.user.id)
    .single();

  if (!student) {
    return NextResponse.json({ error: "Student profile not found." }, { status: 404 });
  }

  let subscriptionId: string | null = null;
  let duration = d.durationMinutes;

  if (d.isTrial) {
    if (student.trial_used) {
      return NextResponse.json(
        { error: "Free trial already used. Please select a monthly plan to continue." },
        { status: 402 }
      );
    }
    duration = 25;
  } else {
    const { data: sub } = await admin
      .from("subscriptions")
      .select("id, classes_remaining")
      .eq("student_id", student.id)
      .eq("status", "ACTIVE")
      .gt("classes_remaining", 0)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!sub) {
      return NextResponse.json(
        { error: "No active class credits remaining. Book a free trial or activate a plan." },
        { status: 402 }
      );
    }
    subscriptionId = sub.id;
  }

  const end = new Date(start.getTime() + duration * 60_000);
  const livekitRoomName = `qari-room-${crypto.randomUUID().slice(0, 12)}`;

  const { data: booking, error: bookErr } = await admin
    .from("class_bookings")
    .insert({
      teacher_id: teacher.id,
      student_id: student.id,
      child_id: d.childId || null,
      subscription_id: subscriptionId,
      is_trial: d.isTrial,
      subject: d.subject,
      start_time: start.toISOString(),
      end_time: end.toISOString(),
      duration_minutes: duration,
      status: "CONFIRMED",
      livekit_room_name: livekitRoomName,
    })
    .select("id, livekit_room_name, start_time, end_time")
    .single();

  if (bookErr) {
    if (bookErr.code === "23P01") {
      return NextResponse.json(
        { error: "This time slot was just booked by another student. Please choose another slot." },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: "Failed to create booking." }, { status: 500 });
  }

  // Create class_sessions record
  await admin.from("class_sessions").insert({
    booking_id: booking.id,
    livekit_room_name: booking.livekit_room_name,
  });

  if (d.isTrial) {
    await admin.from("students").update({ trial_used: true }).eq("id", student.id);
  } else if (subscriptionId) {
    const { data: sub } = await admin
      .from("subscriptions")
      .select("classes_remaining")
      .eq("id", subscriptionId)
      .single();
    if (sub) {
      await admin
        .from("subscriptions")
        .update({ classes_remaining: Math.max(0, sub.classes_remaining - 1) })
        .eq("id", subscriptionId);
    }
  }

  // Alert Teacher & Student
  await Promise.all([
    dispatchNotification({
      userId: teacher.user_id,
      type: "NEW_BOOKING",
      title: d.isTrial ? "New Free Trial Class Booked" : "New 1-on-1 Class Booked",
      body: `Subject: ${d.subject} at ${start.toUTCString()}`,
      actionUrl: "/app/teacher",
      metadata: { bookingId: booking.id },
    }),
    dispatchNotification({
      userId: auth.user.id,
      type: "BOOKING_CONFIRMED",
      title: "Class Confirmed",
      body: `Your ${d.subject} class is booked. Join button opens 5 minutes before start.`,
      actionUrl: "/app/student/calendar",
      metadata: { bookingId: booking.id },
    }),
  ]);

  return NextResponse.json({ ok: true, booking });
}

export async function PATCH(req: Request) {
  const auth = await requireApiUser(["STUDENT", "TEACHER", "SUPER_ADMIN"]);
  if ("error" in auth) return auth.error;

  const { bookingId, action, reason } = (await req.json()) as {
    bookingId?: string;
    action?: "CANCEL";
    reason?: string;
  };

  if (!bookingId || action !== "CANCEL") {
    return NextResponse.json({ error: "Invalid cancellation request" }, { status: 400 });
  }

  const admin = getSupabaseAdmin();
  const { data: booking } = await admin
    .from("class_bookings")
    .select("id, student_id, teacher_id, subscription_id, is_trial, start_time, status")
    .eq("id", bookingId)
    .single();

  if (!booking || booking.status === "CANCELLED") {
    return NextResponse.json({ error: "Booking not found or already cancelled" }, { status: 404 });
  }

  // Verify ownership
  const { data: stu } = await admin.from("students").select("user_id").eq("id", booking.student_id).single();
  const { data: tch } = await admin.from("teachers").select("user_id").eq("id", booking.teacher_id).single();

  if (
    auth.user.role !== "SUPER_ADMIN" &&
    stu?.user_id !== auth.user.id &&
    tch?.user_id !== auth.user.id
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const hoursBefore = (new Date(booking.start_time).getTime() - Date.now()) / (1000 * 60 * 60);
  await admin
    .from("class_bookings")
    .update({
      status: "CANCELLED",
      cancellation_reason: reason || "Cancelled by participant",
      cancelled_by: auth.user.id,
    })
    .eq("id", booking.id);

  // Restore credit if cancelled >= 6 hours ahead (or if cancelled by teacher/admin)
  if (booking.subscription_id && (hoursBefore >= 6 || auth.user.role !== "STUDENT")) {
    const { data: sub } = await admin
      .from("subscriptions")
      .select("classes_remaining")
      .eq("id", booking.subscription_id)
      .single();
    if (sub) {
      await admin
        .from("subscriptions")
        .update({ classes_remaining: sub.classes_remaining + 1 })
        .eq("id", booking.subscription_id);
    }
  }

  if (stu?.user_id && stu.user_id !== auth.user.id) {
    await dispatchNotification({
      userId: stu.user_id,
      type: "CLASS_CANCELLED",
      title: "Class Cancelled by Teacher",
      body: `Your upcoming class was cancelled. Your class credit has been restored.`,
      actionUrl: "/app/student/calendar",
    });
  }
  if (tch?.user_id && tch.user_id !== auth.user.id) {
    await dispatchNotification({
      userId: tch.user_id,
      type: "CLASS_CANCELLED",
      title: "Class Cancelled by Student",
      body: `A scheduled class was cancelled.`,
      actionUrl: "/app/teacher",
    });
  }

  return NextResponse.json({ ok: true, creditRestored: hoursBefore >= 6 });
}
