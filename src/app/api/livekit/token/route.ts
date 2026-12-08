import { NextResponse } from "next/server";
import { AccessToken } from "livekit-server-sdk";
import { requireApiUser } from "@/lib/auth/guards";
import { getSupabaseAdmin } from "@/lib/supabase/server";

export async function POST(req: Request) {
  const auth = await requireApiUser(["STUDENT", "TEACHER", "SUPER_ADMIN"], {
    allowDuringImpersonation: false,
  });
  if ("error" in auth) return auth.error;

  const { bookingId } = (await req.json()) as { bookingId?: string };
  if (!bookingId) return NextResponse.json({ error: "Missing bookingId" }, { status: 400 });

  const admin = getSupabaseAdmin();
  const { data: booking } = await admin
    .from("class_bookings")
    .select(
      "id, teacher_id, student_id, start_time, end_time, status, livekit_room_name, teachers(user_id), students(user_id)"
    )
    .eq("id", bookingId)
    .single();

  if (!booking || booking.status === "CANCELLED") {
    return NextResponse.json({ error: "Booking not found or cancelled" }, { status: 404 });
  }

  const tchObj = Array.isArray(booking.teachers) ? booking.teachers[0] : booking.teachers;
  const stuObj = Array.isArray(booking.students) ? booking.students[0] : booking.students;
  const teacherUserId = (tchObj as { user_id?: string } | null)?.user_id;
  const studentUserId = (stuObj as { user_id?: string } | null)?.user_id;

  // Strict authorization: ONLY booked teacher or booked student
  if (auth.user.id !== teacherUserId && auth.user.id !== studentUserId) {
    return NextResponse.json(
      { error: "Only the booked teacher and student may join this classroom." },
      { status: 403 }
    );
  }

  // Enforce 5-minute pre-class join window
  const now = Date.now();
  const startMs = new Date(booking.start_time).getTime();
  const endMs = new Date(booking.end_time).getTime();
  if (now < startMs - 5 * 60 * 1000) {
    return NextResponse.json(
      { error: "Classroom opens 5 minutes before the scheduled start time." },
      { status: 403 }
    );
  }
  if (now > endMs + 45 * 60 * 1000) {
    return NextResponse.json({ error: "Class window has ended." }, { status: 410 });
  }

  const participantRole = auth.user.id === teacherUserId ? "TEACHER" : "STUDENT";
  if (participantRole === "TEACHER") {
    await admin
      .from("class_sessions")
      .update({ teacher_joined_at: new Date().toISOString() })
      .eq("booking_id", booking.id);
  } else {
    await admin
      .from("class_sessions")
      .update({ student_joined_at: new Date().toISOString() })
      .eq("booking_id", booking.id);
  }

  await admin
    .from("class_bookings")
    .update({ status: "IN_PROGRESS" })
    .eq("id", booking.id)
    .eq("status", "CONFIRMED");

  const apiKey = process.env.LIVEKIT_API_KEY || "devkey";
  const apiSecret = process.env.LIVEKIT_API_SECRET || "secret";
  const livekitUrl =
    process.env.NEXT_PUBLIC_LIVEKIT_URL || process.env.LIVEKIT_URL || "";

  const at = new AccessToken(apiKey, apiSecret, {
    identity: `${participantRole.toLowerCase()}-${auth.user.id}`,
    name: auth.user.fullName,
    ttl: "2h",
    metadata: JSON.stringify({ role: participantRole }),
  });

  // Do NOT record by default: roomRecord = false
  at.addGrant({
    roomJoin: true,
    room: booking.livekit_room_name,
    canPublish: true,
    canSubscribe: true,
    canPublishData: true,
    roomRecord: false,
  });

  const token = await at.toJwt();

  return NextResponse.json({
    token,
    roomName: booking.livekit_room_name,
    livekitUrl,
    participantRole,
  });
}
