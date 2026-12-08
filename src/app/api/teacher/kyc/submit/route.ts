import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth/guards";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { notifySuperAdmins } from "@/lib/notifications/dispatch";

export async function POST(req: Request) {
  const auth = await requireApiUser(["TEACHER"]);
  if ("error" in auth) return auth.error;

  const formData = await req.formData();
  const attemptId = String(formData.get("attemptId") || "");
  const answersJson = String(formData.get("answers") || "{}");
  const audioFile = formData.get("audio");

  if (!attemptId) {
    return NextResponse.json({ error: "Missing attemptId" }, { status: 400 });
  }

  let selectedAnswers: Record<string, string> = {};
  try {
    selectedAnswers = JSON.parse(answersJson) as Record<string, string>;
  } catch {
    return NextResponse.json({ error: "Malformed answers JSON" }, { status: 400 });
  }

  const admin = getSupabaseAdmin();
  const { data: teacher } = await admin
    .from("teachers")
    .select("id")
    .eq("user_id", auth.user.id)
    .single();

  if (!teacher) {
    return NextResponse.json({ error: "Teacher profile missing" }, { status: 404 });
  }

  const { data: attempt } = await admin
    .from("kyc_attempts")
    .select("id, teacher_id, question_ids, status, expires_at")
    .eq("id", attemptId)
    .eq("teacher_id", teacher.id)
    .single();

  if (!attempt || attempt.status !== "IN_PROGRESS") {
    return NextResponse.json({ error: "Attempt is not active." }, { status: 400 });
  }

  // Hard 8-minute check (+15s network grace)
  if (Date.now() > new Date(attempt.expires_at).getTime() + 15000) {
    await admin.from("kyc_attempts").update({ status: "EXPIRED" }).eq("id", attempt.id);
    return NextResponse.json({ error: "KYC time limit (8 minutes) expired." }, { status: 408 });
  }

  // Load questions WITH correct_option_id strictly server-side
  const { data: questions } = await admin
    .from("kyc_questions")
    .select("id, question_type, correct_option_id")
    .in("id", attempt.question_ids);

  let audioStoragePath: string | null = null;
  if (audioFile instanceof File && audioFile.size > 0) {
    if (audioFile.size > 15 * 1024 * 1024) {
      return NextResponse.json({ error: "Audio clip exceeds 15MB limit." }, { status: 400 });
    }
    const audioBytes = new Uint8Array(await audioFile.arrayBuffer());
    const ext = audioFile.type.includes("mp4") ? "m4a" : "webm";
    audioStoragePath = `kyc/${teacher.id}/${attempt.id}.${ext}`;
    await admin.storage
      .from("kyc-recordings")
      .upload(audioStoragePath, audioBytes, {
        contentType: audioFile.type || "audio/webm",
        upsert: true,
      });
  }

  let mcqScore = 0;
  let mcqTotal = 0;
  const answerRows: {
    attempt_id: string;
    question_id: string;
    selected_option_id: string | null;
    is_correct: boolean | null;
    audio_storage_path: string | null;
  }[] = [];

  for (const q of questions || []) {
    if (q.question_type === "AUDIO_RECITATION") {
      answerRows.push({
        attempt_id: attempt.id,
        question_id: q.id,
        selected_option_id: null,
        is_correct: null,
        audio_storage_path: audioStoragePath,
      });
    } else {
      mcqTotal += 1;
      const chosen = selectedAnswers[q.id] || null;
      const isCorrect = Boolean(chosen && chosen === q.correct_option_id);
      if (isCorrect) mcqScore += 1;
      answerRows.push({
        attempt_id: attempt.id,
        question_id: q.id,
        selected_option_id: chosen,
        is_correct: isCorrect,
        audio_storage_path: null,
      });
    }
  }

  await admin.from("kyc_answers").insert(answerRows);

  await admin
    .from("kyc_attempts")
    .update({
      status: "SUBMITTED",
      mcq_score: mcqScore,
      mcq_total: mcqTotal,
      submitted_at: new Date().toISOString(),
    })
    .eq("id", attempt.id);

  await admin
    .from("teachers")
    .update({ status: "KYC_REVIEW" })
    .eq("id", teacher.id);

  await notifySuperAdmins({
    type: "KYC_SUBMITTED",
    title: "Teacher KYC Test Submitted",
    body: `${auth.user.fullName} completed KYC test (MCQ ${mcqScore}/${mcqTotal}). Audio ready for review.`,
    actionUrl: "/app/admin",
    metadata: { teacherId: teacher.id, attemptId: attempt.id },
  });

  return NextResponse.json({
    ok: true,
    mcqScore,
    mcqTotal,
    status: "KYC_REVIEW",
  });
}
